// guestmail: the signup email. The account's owner hears of each new contact who signs up to a newsletter through one of
// its forms, as it happens. Each newsletter has its own (notifications.signups), on while unset. Apart from the
// database and the sender (lib/signup-notice.js), so the model and tests can read it.

export const SIGNUP_NOTICES = ["each", "off"];
export const DEFAULT_SIGNUP_NOTICE = "each";
// A newsletter's signup emails in an hour. Past it one last email says they stopped: a flood of signups, people's or a
// script's, must not fill its owner's inbox.
export const SIGNUP_NOTICE_CAP = 20;

export function getSignupNotice(newsletter) {
	const notice = newsletter?.notifications?.signups;
	return SIGNUP_NOTICES.includes(notice) ? notice : DEFAULT_SIGNUP_NOTICE;
}
