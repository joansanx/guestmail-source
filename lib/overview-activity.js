import "server-only";
import Automation from "@/models/Automation";
import AutomationRun from "@/models/AutomationRun";
import Campaign from "@/models/Campaign";
import Contact from "@/models/Contact";
import Message from "@/models/Message";

export const ACTIVITY_LIMIT = 10;

// A visit's arrival and a contact's edit time are not booking events.
export async function bookingActivity(scope, now) {
	const rows = await Contact.aggregate([
		{ $match: { ...scope, "guest.visits.0": { $exists: true } } },
		{ $project: { "guest.visits.bookedAt": 1, "guest.visits.updatedAt": 1, "guest.visits.status": 1, "guest.visits.from": 1 } },
		{ $unwind: { path: "$guest.visits", includeArrayIndex: "position" } },
		{ $project: {
			position: 1, visit: "$guest.visits",
			at: { $cond: [
				{ $in: ["$guest.visits.status", ["cancelled", "no_show"]] },
				"$guest.visits.updatedAt",
				{ $max: ["$guest.visits.bookedAt", "$guest.visits.updatedAt"] },
			] },
		} },
		{ $match: { at: { $type: "date", $lte: now } } },
		{ $sort: { at: -1, _id: -1, position: -1 } },
		{ $limit: ACTIVITY_LIMIT },
	]);
	return rows.map(({ _id, position, visit, at }) => ({
		key: `booking-${_id}-${position}`, href: `/contacts/${_id}`, at, kind: "booking",
		label: visit.status === "cancelled" ? "Booking canceled" : visit.status === "no_show" ? "No-show" :
			visit.bookedAt?.getTime() === at.getTime() ? "New booking" : "Booking updated",
		subject: visit.from?.toISOString().slice(0, 10),
	}));
}

export async function automationActivity(scope, now) {
	const [runs, hotel] = await Promise.all([
		AutomationRun.aggregate([
			{ $match: scope },
			{ $project: { automationId: 1, status: 1, at: { $cond: [
				{ $eq: ["$status", "active"] }, { $ifNull: ["$stepAt", "$createdAt"] }, "$finishedAt",
			] }, createdAt: 1 } },
			{ $match: { at: { $type: "date", $lte: now } } },
			{ $sort: { at: -1, _id: -1 } }, { $limit: ACTIVITY_LIMIT },
		]),
		Campaign.find({ ...scope, "automation.kind": { $exists: true } }).select("subject").lean(),
	]);
	const [flows, emails] = await Promise.all([
		Automation.find({ ...scope, _id: { $in: runs.map((run) => run.automationId) } }).select("name").lean(),
		hotel.length ? Message.find({ ...scope, campaignId: { $in: hotel.map((item) => item._id) }, kind: "campaign",
			status: { $in: ["sent", "delivered"] }, sentAt: { $type: "date", $lte: now } })
			.select("campaignId sentAt").sort({ sentAt: -1 }).limit(ACTIVITY_LIMIT).lean() : [],
	]);
	const names = new Map(flows.map((flow) => [String(flow._id), flow.name]));
	return [
		...runs.filter((run) => names.has(String(run.automationId))).map((run) => ({
			key: `run-${run._id}`, kind: "automation", at: run.at, href: `/automations/${run.automationId}`,
			subject: names.get(String(run.automationId)),
			label: run.status === "done" ? "Automation completed" : run.status === "left" ? "Automation stopped" : "Automation in progress",
		})),
		...emails.map((email) => ({
			key: `auto-email-${email._id}`, kind: "automation", at: email.sentAt, href: "/automations",
			subject: hotel.find((item) => item._id.equals(email.campaignId))?.subject, label: "Automatic email sent",
		})),
	];
}
