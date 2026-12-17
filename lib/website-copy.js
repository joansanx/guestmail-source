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
