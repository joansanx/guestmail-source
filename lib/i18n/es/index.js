// guestmail: the dashboard's Spanish. `entries` is English as upstream wrote it, to the Spanish of Spain a hotel or
// restaurant owner reads: "tú", their words and not a developer's. Each file is one part of the dashboard, in the
// order scripts/i18n_extract.mjs lists its screens; a string two screens share lives in the first.
//
// A key with {placeholders} is a pattern (lib/i18n/translate.js says what each means). What's left in English on
// purpose is in kept.js, which only the coverage reads: it never reaches the browser.
import actions from "./actions.js";
import account from "./account.js";
import campaigns from "./campaigns.js";
import contacts from "./contacts.js";
import errors from "./errors.js";
import { formatNumber, lists, patterns, shapes } from "./patterns.js";
import screens from "./screens.js";
import settings from "./settings.js";
import shell from "./shell.js";

const dictionary = {
	entries: { ...actions, ...errors, ...account, ...settings, ...screens, ...contacts, ...campaigns, ...shell, ...patterns },
	lists,
	shapes,
	formatNumber,
};

// Legacy server messages and product labels coexist during the rebrand.
for (const [key, value] of Object.entries(dictionary.entries)) {
	if (typeof value !== "string" || !key.includes("GuestMail")) continue;
	const brand = (text) => text.replace(/\bGuestMail\b(?! AI\b| Cloud\b)/g, "GuestMail AI");
	dictionary.entries[brand(key)] ??= brand(value);
}

export default dictionary;
