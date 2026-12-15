// English until the person explicitly chooses another language.
export const LOCALE_COOKIE = "locale";
export const DEFAULT_LOCALE = "en";
// Each language under its own name, whatever the dashboard's.
export const LOCALES = [
	{ id: "en", label: "English" },
	{ id: "es", label: "Español" },
];

// The <html> attribute the page gets once it's translated, and how long the page waits for it before it shows anyway,
// in English: a translation that fails must never leave a blank page.
export const READY_ATTRIBUTE = "data-translated";
export const REVEAL_AFTER_MS = 1000;

const isLocale = (value) => LOCALES.some(({ id }) => id === value);

export function resolveLocale(saved) {
	return isLocale(saved) ? saved : DEFAULT_LOCALE;
}
