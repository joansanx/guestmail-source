import "server-only";
import { AUTOMATION_OFF_CODE } from "@/lib/automation-rules";
import { connectDb } from "@/lib/db";
import { queueCampaign, sendToMoreContacts } from "@/lib/sending";
import { findPropertyTimeZone } from "@/lib/segment-queries";
import { hourIn, PROPERTY_TIME_ZONE } from "@/lib/time-zone";
import Campaign from "@/models/Campaign";

// Hotel automations evaluate the property's local sending hours. A campaign reaches each contact only once.
export const AUTOMATIONS = [
	{
		kind: "pre_arrival",
		template: "pre-arrival-extras",
		label: "Before arrival",
		description: "Guests arriving in the next 3 days: dinner, spa and experiences to book ahead.",
		conditions: [{ field: "stay", op: "arriving_in", value: 3 }],
	},
	{
		kind: "post_stay",
		template: "post-stay",
		label: "After the stay",
		description: "Guests who left in the last 2 days: thanks, a review and a reason to come back.",
		conditions: [{ field: "stay", op: "left_in", value: 2 }],
	},
	{
		kind: "birthday",
		template: "celebration",
		label: "Birthday",
		description: "Guests whose birthday is in the next 14 days: an offer to celebrate with you.",
		conditions: [{ field: "birthday", op: "in_next", value: 14 }],
	},
	{
		kind: "win_back",
		template: "direct-booking-return",
		label: "Come back",
		description: "Guests who stayed before but not in the last 12 months, with nothing booked: a reason to return.",
		conditions: [
			{ field: "visits", op: "at_least", value: 1 },
			{ field: "last_visit", op: "not_within", value: 365 },
			{ field: "stay", op: "none_upcoming" },
		],
	},
];
export const AUTOMATION_KINDS = AUTOMATIONS.map(({ kind }) => kind);
const SEND_HOURS = { from: 9, to: 20 };
// A template's square brackets are for the owner: a price, a code, a link. An automation never sends them as they are.
// A bracket followed by "(" is a link's text.
const PLACEHOLDER = /\[[^\][\n]{1,160}\](?!\()/;

export function findPlaceholder(text) {
	return String(text ?? "").match(PLACEHOLDER)?.[0] ?? null;
}

export function getAutomation(kind) {
	return AUTOMATIONS.find((automation) => automation.kind === kind) ?? null;
}

export function isSendingHour(now = new Date(), timeZone = PROPERTY_TIME_ZONE) {
	const hour = hourIn(now, timeZone);
	return hour >= SEND_HOURS.from && hour < SEND_HOURS.to;
}

const QUIET_CODES = new Set(["no_recipients"]);

// Every hour (app/api/cron/hourly): each automation that's on sends to whoever joined its segment since its last run. A
// failure is kept on the automation for its page and tried again next hour. One that's going out or paused waits.
export async function runAutomations(now = new Date()) {
	await connectDb();
	const campaigns = await Campaign.find({ "automation.enabled": true, $or: [{ status: { $in: ["draft", "sent"] } }, { status: "paused", pauseCode: AUTOMATION_OFF_CODE }] })
		.setOptions({ crossAccount: true })
		.select("accountId newsletterId status")
		.lean();
	const result = { sent: 0, failed: 0 };
	for (const campaign of campaigns) {
		const one = { accountId: campaign.accountId, _id: campaign._id };
		try {
			if (!isSendingHour(now, await findPropertyTimeZone(campaign.accountId, campaign.newsletterId))) continue;
			const send = campaign.status === "sent" ? sendToMoreContacts : queueCampaign;
			await send({ accountId: campaign.accountId, campaignId: campaign._id });
			result.sent += 1;
			await Campaign.updateOne(one, { $unset: { "automation.problem": 1 } });
		} catch (error) {
			if (QUIET_CODES.has(error.code)) {
				await Campaign.updateOne(one, { $unset: { "automation.problem": 1 } });
				continue;
			}
			result.failed += 1;
			await Campaign.updateOne(one, { $set: { "automation.problem": String(error.message).slice(0, 300) } });
		}
	}
	return result;
}
