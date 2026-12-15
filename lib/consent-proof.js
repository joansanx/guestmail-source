import { getSiteNotice } from "./archive-notice.js";
import { getPrivacyNoticeText, getVenueLanguage } from "./venue-legal.js";
import ConsentText from "../models/ConsentText.js";
export { hashNotice } from "./notice-hash.js";

export const CONSENT_CHANGED = "The privacy notice changed. Reload the form and try again.";
export const CONSENT_UNAVAILABLE = "Couldn't save your signup. Reload the form and try again.";
export const CONSENT_REQUIRED = "Tick the box to accept the privacy policy.";

// Persist the exact version shown before touching the contact or scheduling any email. A failed write rejects the
// signup; an unused text is harmless if the subsequent contact write fails. The contact stores this proof atomically.
// accepted: the person ticked the privacy box (components/NoticePrivacy.jsx); without it there's no signup.
export async function prepareConsent({ newsletter, noticeHash, accepted, channel, url = "", now = new Date() }) {
	if (!accepted) throw Object.assign(new Error(CONSENT_REQUIRED), { code: "consent_required" });
	const notice = getSiteNotice(newsletter);
	if (typeof noticeHash !== "string" || noticeHash !== notice.hash) {
		throw Object.assign(new Error(CONSENT_CHANGED), { code: "consent_changed" });
	}
	const text = getPrivacyNoticeText(notice);
	const language = getVenueLanguage(newsletter);
	try {
		const saved = await ConsentText.updateOne(
			{ accountId: newsletter.accountId, newsletterId: newsletter._id, hash: notice.hash },
			{ $setOnInsert: { text, language } },
			{ upsert: true }
		);
		if (!saved.acknowledged || !(saved.matchedCount || saved.upsertedCount)) throw new Error("Consent text not persisted");
	} catch {
		throw Object.assign(new Error(CONSENT_UNAVAILABLE), { code: "consent_unavailable" });
	}
	return { hash: notice.hash, channel, url: String(url).slice(0, 500), language, at: now };
}
