import { z } from "zod";

export function validBrief(text) {
	return typeof text === "string" && text.trim().length >= 5 && text.length <= 400 && !/@|https?:|www\.|(?:\d[ .()-]*){7}/i.test(text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, ""));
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

// Copy commercial details from the request, never from model output.
export function offerPlan(brief, language) {
	if (!validBrief(brief) || /[<>{}\[\]]/.test(brief)) return null;
	const q = brief.replace(/\s+/g, " ").trim();
	const amount = q.match(/(?<![\d.,+-])([1-9]\d?)\s*%/)?.[1];
	if (!amount || q.split("%").length !== 2) return null;
	const codePattern = /\b(?:(?:con|with|using|usa|use|el|the)\s+)?(?:el |the )?(?:promo )?(?:c[oó]digo|code)\s*(?:[:=]\s*|is |es )?["“«']?([a-z0-9][a-z0-9-]{0,23})["”»']?(?=[.,;!?\s]|$)/i;
	const code = q.match(codePattern)?.[1]?.toUpperCase() ?? "DIRECT" + amount;
	const clean = q.replace(codePattern, "").replace(/\s+([.,;])/g, "$1").replace(/\s+/g, " ").trim();
	if (/\b(?:code|c[oó]digo)\b/i.test(clean)) return null;
	const dates = [...clean.matchAll(/\b(?:(\d{4})-(\d\d)-(\d\d)|(\d{1,2})\/(\d{1,2})\/(\d{4}))\b/g)];
	for (const match of dates) {
		const y = Number(match[1] || match[6]), m = Number(match[2] || match[5]), d = Number(match[3] || match[4]);
		const date = new Date(Date.UTC(y, m - 1, d));
		if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
	}
	if (dates.length === 2) {
		const key = (v) => Number(v[1] || v[6]) * 10000 + Number(v[2] || v[5]) * 100 + Number(v[3] || v[4]);
		if (key(dates[0]) > key(dates[1])) return null;
	}
	const text = clean.replace(/^(?:(?:quiero|me gustaría|por favor|crea|crear|ofrece|ofrecer|dar|haz|prepara|una?|oferta|del?|please|i want to|offer|give|guests|a|create|invite guests to subscribe for)\s+)+(?=\d{1,2}\s*%)/i, "").replace(/[\s,;.]+$/, "");
	if (!text.includes(amount + "%") && !text.includes(amount + " %")) return null;
	return { code, text, label: language === "es" ? "Código" : "Code" };
}

const welcomeSchema = z.object({
	subject: line(60), welcome: line(500), terms: line(120),
}).strict();

export function welcomePlan(brief, language, value) {
	const plan = offerPlan(brief, language);
	const parsed = welcomeSchema.safeParse(value);
	if (!plan || !parsed.success) return null;
	const { subject, welcome, terms } = parsed.data;
	if (terms !== plan.text || /[\d%$€£\[\]]|https?:|www\./i.test(subject + welcome) || /[\[\]]/.test(terms)) return null;
	return { ...plan, subject, body: welcome + "\n\n" + terms + "\n\n" + plan.label + ": " + plan.code };
}
