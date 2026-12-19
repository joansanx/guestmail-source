import { isReservedSlug } from "./reserved-slugs.js";

export function hotelPreview(env = process.env) {
	return env.GUESTMAIL_PREVIEW === "true" && env.MAILCHEAP_CLOUD !== "true" && env.SALES_PAUSED === "true" && env.SENDING_ENABLED === "false";
}

export function hotelLive(env = process.env) {
	return env.GUESTMAIL_BLOG_LIVE === "true" && env.MAILCHEAP_CLOUD === "true" && env.GUESTMAIL_PREVIEW !== "true";
}

export function reviewEnabled(env = process.env) {
 return hotelPreview(env) || (hotelLive(env) && env.GUESTMAIL_EDITORIAL_LIVE === "true");
}

export function blogHost(value, env = process.env) {
	if (typeof value !== "string") return null;
	const label = value.trim().toLowerCase();
	if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(label) || label.includes("--") || isReservedSlug(label)
		|| ["preprod","preview","test","demo","staging","myhotel","localhost","guestmail"].includes(label)) return null;
	const demo = ["brisa-lenta-demo","hotel-faro-demo"].includes(label);
	if (hotelLive(env) && (demo || label.startsWith("preview-"))) return null;
	if (hotelPreview(env) && !demo && !label.startsWith("preview-")) return label.length <= 55 ? "preview-" + label + ".myhotel.blog" : null;
	return label + ".myhotel.blog";
}

export function hotelStory(data, evidence) {
	const limits = { description: 200, title: 150, article: 2500 };
	const story = {};
	for (const [field, max] of Object.entries(limits)) {
		if (typeof data?.[field] !== "string") return null;
		const text = data[field].trim();
		if (text.length < (field === "article" ? 100 : 5) || text.length > max || /[<>@{}\[\]\\]|https?:|www\.|\p{Cc}/iu.test(text.replace(/\n/g, ""))) return null;
		if (field !== "article" && text.includes("\n")) return null;
		if ((text.match(/\d+(?:[.,]\d+)?%?/g) ?? []).some(n => !(evidence.match(/\d+(?:[.,]\d+)?%?/g) ?? []).includes(n))) return null;
		story[field] = text;
	}
	return story;
}
