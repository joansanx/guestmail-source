import "server-only";
import { findOwnerEmail } from "@/lib/accounts";
import { APP_NAME, getAppUrl, isCloud } from "@/lib/config";
import { getCountryName } from "@/lib/countries";
import { NOTIFICATIONS_PATH } from "@/lib/newsletter-sections";
import { getNewsletterPagePath } from "@/lib/newsletters";
import { canSendPlatformEmail, sendPlatformEmail } from "@/lib/platform-email";
import { isRateLimited } from "@/lib/rate-limit";
import { escapeHtml } from "@/lib/render-email";
import { SIGNUP_NOTICE_CAP, getSignupNotice } from "@/lib/signup-notice-rules";
import Newsletter from "@/models/Newsletter";

const PER_NEWSLETTER = { name: "signup-notice", limit: SIGNUP_NOTICE_CAP, window: "1 h" };
// Past the cap, the one email an hour that says the others stopped.
const PAUSED = { name: "signup-notice-paused", limit: 1, window: "1 h" };
// A new contact a form put on the list, or one who is still to confirm. One a suppression stopped is no signup.
const JOINED_STATUSES = ["active", "pending"];
const WRAP = "max-width:480px;margin:0 auto;padding:32px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#18181b";
const LINE = "margin:0 0 12px;font-size:15px;line-height:1.5";
const SMALL = "margin:24px 0 0;font-size:13px;line-height:1.5;color:#71717a";

// In the newsletter's language, as its built-in emails are (lib/confirmation-content.js): Spanish once its owner chose
// it, English otherwise.
const WORDS = {
	en: {
		subject: (name, email) => `New signup to ${name}: ${email}`,
		opening: (email, name, where) => `${email} signed up to ${name} through ${where}.`,
		formOn: (domain) => `the form on ${domain}`,
		sources: { website: "the signup form", embed: "the form on your site" },
		aForm: "a form",
		firstName: "First name",
		country: "Country",
		pending: "They join the list once they confirm their email.",
		contacts: "Your contacts",
		seeContacts: "See your contacts",
		footer: (name) => `You get this email for each new signup to ${name}.`,
		turnOff: "Turn it off",
		pauseSubject: (name) => `Many new signups to ${name}`,
		pauseOpening: (name) =>
			`Over ${SIGNUP_NOTICE_CAP} people signed up to ${name} in the last hour, so ${APP_NAME} stops emailing you about each one until they slow down.`,
		pauseAdvice: "They are all in your contacts. If they look like junk, a script may be filling in your form.",
	},
	es: {
		subject: (name, email) => `Alta nueva en ${name}: ${email}`,
		opening: (email, name, where) => `${email} se ha apuntado a ${name} desde ${where}.`,
		formOn: (domain) => `el formulario de ${domain}`,
		sources: { website: "el formulario de alta", embed: "el formulario de tu web" },
		aForm: "un formulario",
		firstName: "Nombre",
		country: "País",
		pending: "Entrará en la lista cuando confirme su correo.",
		contacts: "Tus contactos",
		seeContacts: "Ver tus contactos",
		footer: (name) => `Recibes este correo por cada alta nueva en ${name}.`,
		turnOff: "Desactivarlo",
		pauseSubject: (name) => `Muchas altas nuevas en ${name}`,
		pauseOpening: (name) =>
			`Más de ${SIGNUP_NOTICE_CAP} personas se han apuntado a ${name} en la última hora, así que ${APP_NAME} deja de avisarte de cada una hasta que bajen el ritmo.`,
		pauseAdvice: "Están todas en tus contactos. Si parecen falsas, puede que un programa esté rellenando tu formulario.",
	},
};

const languageOf = (newsletter) => (newsletter?.agent?.language === "es" ? "es" : "en");

// lines: plain text, as the text part has them; escaped here for the HTML part.
function toEmail({ newsletter, words, subject, lines }) {
	const appUrl = getAppUrl();
	const id = String(newsletter._id);
	const contactsUrl = `${appUrl}${getNewsletterPagePath(id, "/contacts")}`;
	const settingsUrl = `${appUrl}${getNewsletterPagePath(id, NOTIFICATIONS_PATH)}`;
	const footer = words.footer(newsletter.name);
	const paragraphs = [...lines.map(escapeHtml), `<a href="${contactsUrl}" style="color:#18181b">${words.seeContacts}</a>`];
	return {
		subject,
		text: [...lines, "", `${words.contacts}: ${contactsUrl}`, "", `${footer} ${words.turnOff}: ${settingsUrl}`].join("\n"),
		html: `<div style="${WRAP}">${paragraphs.map((line) => `<p style="${LINE}">${line}</p>`).join("")}<p style="${SMALL}">${escapeHtml(footer)} <a href="${settingsUrl}" style="color:#71717a">${words.turnOff}</a></p></div>`,
	};
}

// What the form's visitor typed (address, first name) and the site the form was on go into the HTML escaped: they
// aren't the owner's words.
export function renderSignupNotice({ newsletter, contact, sourceDomain = "" }) {
	const language = languageOf(newsletter);
	const words = WORDS[language];
	const where = sourceDomain ? words.formOn(sourceDomain) : (words.sources[contact.source] ?? words.aForm);
	const country = getCountryName(contact.country) && new Intl.DisplayNames([language], { type: "region" }).of(contact.country);
	return toEmail({
		newsletter,
		words,
		subject: words.subject(newsletter.name, contact.email),
		lines: [
			words.opening(contact.email, newsletter.name, where),
			contact.firstName && `${words.firstName}: ${contact.firstName}`,
			country && `${words.country}: ${country}`,
			contact.status === "pending" && words.pending,
		].filter(Boolean),
	});
}

export function renderSignupPause({ newsletter }) {
	const words = WORDS[languageOf(newsletter)];
	return toEmail({ newsletter, words, subject: words.pauseSubject(newsletter.name), lines: [words.pauseOpening(newsletter.name), words.pauseAdvice] });
}

// Once the signup's response is out (the forms call it in after()). Never throws: the signup already went through.
// GuestMail Cloud only, like the summary: a self-hosted server has no page to turn it off. The newsletter is read
// again, as each form loads it with its own fields and a setting that isn't there must not read as "on".
export async function notifySignup({ newsletter, contact, sourceDomain = "" }) {
	try {
		if (!isCloud() || !JOINED_STATUSES.includes(contact.status)) return { skipped: "not_due" };
		if (!canSendPlatformEmail()) {
			console.warn(`[signup-notice] Not sent for ${contact._id}: GuestMail's own emails have no way out`);
			return { skipped: "no_platform_email" };
		}
		const { accountId, _id } = newsletter;
		const saved = await Newsletter.findOne({ accountId, _id }).select({ name: 1, notifications: 1, "agent.language": 1 }).lean();
		if (!saved || getSignupNotice(saved) === "off") return { skipped: saved ? "off" : "newsletter_gone" };
		const to = await findOwnerEmail(accountId);
		if (!to) return { skipped: "no_owner" };

		const key = String(_id);
		const isOverCap = await isRateLimited({ ...PER_NEWSLETTER, key });
		if (isOverCap && (await isRateLimited({ ...PAUSED, key }))) return { skipped: "paused" };
		await sendPlatformEmail({ to, ...(isOverCap ? renderSignupPause({ newsletter: saved }) : renderSignupNotice({ newsletter: saved, contact, sourceDomain })) });
		return { sent: isOverCap ? "pause" : "signup" };
	} catch (error) {
		console.error(`[signup-notice] Email for ${contact?._id} failed:`, error?.message);
		return { failed: true };
	}
}
