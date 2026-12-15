import { createHash } from "node:crypto";

// guestmail: the editable campaign fields an approval preview authorizes. Segment membership stays dynamic.
const FIELDS = ["subject", "previewText", "format", "markdown", "html", "revision", "publishTo", "segmentId", "authorId", "audienceLimit"];
export function getCampaignApprovalVersion(campaign) {
	const snapshot = { id: String(campaign._id), newsletter: String(campaign.newsletterId) };
	for (const field of FIELDS) snapshot[field] = campaign[field] ?? null;
	return createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
}

// The scheduling update must still find the fields whose version it checked before doing asynchronous checks.
export function getCampaignApprovalFilter(campaign) {
	return Object.fromEntries(FIELDS.map((field) => [field, campaign[field] ?? null]));
}
