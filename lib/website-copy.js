import { z } from "zod";

export function validBrief(text) {
	return typeof text === "string" && text.trim().length >= 5 && text.length <= 400 && !/@|https?:|www\.|(?:\d[ .()-]*){7}/i.test(text);
}

const line = (max) => z.string().trim().min(1).max(max).regex(/^[^<>@{}\r\n]+$/);
const schema = z.object({ description: line(200), button: line(24), subscribed: line(120) }).strict();

export function websiteCopy(brief, value) {
	const parsed = schema.safeParse(value);
	if (!parsed.success) return null;
	const text = Object.values(parsed.data).join(" ");
	if (/https?:|www\./i.test(text)) return null;
	const given = brief.match(/\d+(?:[.,]\d+)?%?/g) ?? [];
	if (text.match(/\d+(?:[.,]\d+)?%?/g)?.some((number) => !given.includes(number))) return null;
	return parsed.data;
}

// Only explicit whole percentages. The model never chooses the commercial terms.
export function offerPlan(brief, language) {
	if (!validBrief(brief)) return null;
	const match = brief.trim().match(/^(?:oferta del |invite guests to subscribe for a )?([1-9]\d?)\s*%(?: off direct bookings| discount on direct bookings| de descuento en reservas directas)?(?: (?:con código|código|code|with code) ([a-z0-9][a-z0-9-]{0,23}))?\.?$/i);
	if (!match) return null;
	const [, amount, custom] = match;
	const code = custom?.toUpperCase() ?? "DIRECT" + amount;
	if (!/^[A-Z0-9][A-Z0-9-]{0,23}$/.test(code)) return null;
	const es = language === "es";
	const text = es ? amount + "% de descuento al reservar directamente" : amount + "% off direct bookings";
	const subject = es ? "Tu descuento del " + amount + "%" : "Your " + amount + "% direct booking discount";
	const body = es
		? "¡Gracias por suscribirte!\n\nUsa el código " + code + " al reservar directamente y disfruta de un " + amount + "% de descuento."
		: "Thanks for subscribing!\n\nUse code " + code + " when you book directly with us to get " + amount + "% off.";
	return { code, text, subject, body };
}
