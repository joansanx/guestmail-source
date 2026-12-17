import { getPropertyTimeZone, readDateKey, shiftDateKey, startOfDateKey } from "./time-zone.js";

export function offerDeadline(day, newsletter) {
	if (!day) return null;
	if (!readDateKey(day)) return new Date(0);
	return startOfDateKey(shiftDateKey(day, 1), getPropertyTimeZone(newsletter));
}

export function visibleOffer(newsletter, now = new Date()) {
	const end = offerDeadline(newsletter?.signupForm?.offerUntil, newsletter);
	if (!end || now < end) return newsletter;
	return { ...newsletter, signupForm: { ...newsletter.signupForm, offerCode: "", offerText: "", offerUnique: false } };
}

export function offerEnded(automation, now = new Date()) {
	return Boolean(automation?.offerExpiresAt && new Date(automation.offerExpiresAt) <= now);
}

// Suggestions only. The operator confirms the last inclusive date in a calendar.
export function suggestedEnd(text) {
	const months = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre january february march april may june july august september october november december".split(" ");
	const matches = [...text.toLowerCase().matchAll(/\b(?:(\d{4}-\d\d-\d\d)|(\d{1,2})\/(\d{1,2})\/(\d{4})|(\d{1,2}) (?:de )?([a-z]+) (?:de )?(\d{4})|([a-z]+) (\d{1,2}),? (\d{4}))\b/g)];
	for (const m of matches.reverse()) {
		const index = months.indexOf(m[6] || m[8]);
		if (!m[1] && !m[2] && index < 0) continue;
		const month = String(m[3] || index % 12 + 1).padStart(2, "0");
		const day = String(m[2] || m[5] || m[9]).padStart(2, "0");
		return readDateKey(m[1] || [m[4] || m[7] || m[10], month, day].join("-")) || "";
	}
	return "";
}
