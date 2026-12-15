import Link from "next/link";
import { CalendarClock, FilePenLine, Users, PauseCircle, ArrowUpRight, Mail, UserPlus, CalendarCheck, Zap } from "lucide-react";
import { formatNumber } from "@/lib/format";
import { ACTIVITY_LIMIT, bookingActivity, automationActivity } from "@/lib/overview-activity";
import Campaign from "@/models/Campaign";
import Contact from "@/models/Contact";

async function loadActivity(scope, canManage) {
	const now = new Date();
	const campaigns = { ...scope, "automation.stepId": { $exists: false } };
	const active = { ...scope, status: "active" };
	const [contacts, drafts, scheduled, paused, recent, sent, joins, bookings, automations, upcoming] = await Promise.all([
		Contact.countDocuments(active),
		...["draft", "scheduled", "paused"].map((status) => Campaign.countDocuments({ ...campaigns, status })),
		Campaign.find({ ...campaigns, "automation.kind": { $exists: false }, status: { $nin: ["canceled", "sent"] } }).select("subject createdAt sentAt status").sort({ createdAt: -1 }).limit(ACTIVITY_LIMIT).lean(),
		Campaign.find({ ...campaigns, "automation.kind": { $exists: false }, status: "sent", sentAt: { $type: "date" } }).select("subject sentAt").sort({ sentAt: -1 }).limit(ACTIVITY_LIMIT).lean(),
		Contact.find({ ...active, subscribedAt: { $type: "date" } }).select("subscribedAt").sort({ subscribedAt: -1 }).limit(ACTIVITY_LIMIT).lean(),
		bookingActivity(scope, now),
		canManage ? automationActivity(scope, now) : [],
		Campaign.find({ ...campaigns, status: "scheduled", scheduledAt: { $gte: new Date() } }).select("subject scheduledAt").sort({ scheduledAt: 1 }).limit(5).lean(),
	]);
	const events = [
		...bookings, ...automations,
		...[...recent, ...sent].map((item) => ({ ...item, at: item.sentAt || item.createdAt, label: item.sentAt ? "Campaign sent" : "Campaign created" })),
		...joins.map((item) => ({ ...item, at: item.subscribedAt, label: "New subscriber", contact: true })),
	].filter((item) => item.at && item.at <= now).sort((a, b) => b.at - a.at).slice(0, ACTIVITY_LIMIT);
	return { counts: [contacts, drafts, scheduled, paused], events, upcoming };
}

export default async function PanelActivity({ accountId, newsletterId, timeZone, setupPath, canManage = false }) {
	const { counts, events, upcoming } = newsletterId ? await loadActivity({ accountId, newsletterId }, canManage) : { counts: [0, 0, 0, 0], events: [], upcoming: [] };
	const date = new Intl.DateTimeFormat("en-GB", { timeZone, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
	const cards = [
		["Active subscribers", Users, "/contacts", "text-emerald-600"],
		["Campaign drafts", FilePenLine, "/campaigns", "text-blue-600"],
		["Scheduled campaigns", CalendarClock, "/campaigns", "text-violet-600"],
		["Paused campaigns", PauseCircle, "/campaigns", "text-amber-600"],
	];
	return (
		<div className="space-y-4">
			<h2 className="font-semibold">Current snapshot</h2>
			<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
				{cards.map(([label, Icon, href, tone], i) => (
					<Link key={label} href={setupPath || href} className="rounded-2xl bg-card p-4 shadow-border hover:bg-muted/50 sm:p-5">
						<div className="flex items-center justify-between"><Icon className={`size-5 ${tone}`} /><ArrowUpRight className="size-4 text-muted-foreground" /></div>
						<div className="mt-4 text-3xl font-semibold tracking-tight tabular-nums">{formatNumber(counts[i])}</div>
						<div className="mt-1 text-sm text-muted-foreground">{label}</div>
					</Link>
				))}
			</div>
			<div className="grid gap-4 md:grid-cols-2">
				{[events, upcoming].map((rows, index) => {
					function renderRow(row) {
							const Icon = row.kind === "booking" ? CalendarCheck : row.kind === "automation" ? Zap : row.contact ? UserPlus : index ? CalendarClock : Mail;
							const at = row.at || row.scheduledAt;
							return (
								<Link key={row.key || String(row._id)} href={row.href || `/${row.contact ? "contacts" : "campaigns"}/${row._id}`} className="flex items-center gap-3 border-t py-3 text-sm hover:underline">
									<Icon className={row.kind === "booking" ? "size-4 shrink-0 text-emerald-600" : row.kind === "automation" ? "size-4 shrink-0 text-violet-600" : "size-4 shrink-0 text-muted-foreground"} />
									<div className="min-w-0 flex-1">
										{row.label && <div>{row.label}</div>}
										{!row.contact && (!row.kind || row.subject) && <div className="truncate font-medium">{row.subject || "Untitled campaign"}</div>}
									</div>
									<time className="shrink-0 text-xs tabular-nums text-muted-foreground" dateTime={at.toISOString()} title={timeZone}>{date.format(at)}</time>
								</Link>
							);
						}
					return (
					<section key={index} className="min-w-0 rounded-2xl bg-card p-5 shadow-border">
						<h2 className="mb-3 font-semibold">{index ? "Next campaigns" : "Latest activity"}</h2>
						{rows.length === 0 && <p className="py-2 text-sm text-muted-foreground">{index ? "No upcoming campaigns." : "Recent activity will appear here."}</p>}
						{rows.slice(0, 5).map(renderRow)}
						{rows.length > 5 && (
							<details>
								<summary className="cursor-pointer border-t pt-3 text-sm font-medium">More activity</summary>
								{rows.slice(5).map(renderRow)}
							</details>
						)}
					</section>
					);
				})}
			</div>
			{setupPath && <Link className="inline-flex rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href={setupPath}>Add your venue</Link>}
		</div>
	);
}
