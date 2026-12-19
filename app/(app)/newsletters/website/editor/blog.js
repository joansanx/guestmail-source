"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/selected-newsletter";
import { scopedNewsletter } from "@/lib/account-scope";
import { isBlocked } from "@/lib/account-state";
import { runDashboardAction } from "@/lib/actions/dashboard";
import { isRateLimited } from "@/lib/rate-limit";
import { revalidateArchive } from "@/lib/archive-data";
import { workflowEndpoint } from "@/lib/automation-assistant";
import { evidenceFor, guidePrompt, guideFor } from "@/lib/hotel-guide";
import { blogHost, hotelLive, hotelPreview, hotelStory } from "@/lib/hotel-setup";
import { calendar } from "@/lib/hotel-calendar";
import { getPropertyTimeZone, shiftDateKey, readDateKey, toDateKey } from "@/lib/time-zone";
import { validCity, researchDestination } from "@/lib/editorial-destination";
import Newsletter from "@/models/Newsletter";

async function context(id, name, limit) {
	if (!hotelPreview() && !hotelLive()) return null;
	const { account, selected } = await requireRole("admin");
	if (!selected || String(selected._id) !== id || isBlocked(account) || account.deletion?.requestedAt) return null;
	if (await isRateLimited({ name, key: String(account._id), window: "1 m", limit })) return null;
	return { account, selected };
}

export async function chooseBlog(id, label, previous, save) {
	const ctx = await context(id, "hotel-address", 20);
	if (!ctx) return { error: "access" };
	const { selected, account } = ctx;
	const host = label === null ? null : blogHost(label);
	if (!host && label !== null) return { error: "invalid" };
	const current = selected.archiveHost ?? null;
	if (current !== previous || (current && !current.endsWith(".myhotel.blog"))) return { error: "changed" };
	if (host) {
		const taken = await Newsletter.exists({ _id: { $ne: selected._id }, $or: [
			{ archiveHost: host }, { slug: host.split(".")[0] }, { pastHosts: host }, { "websiteDomain.host": host }
		] }).setOptions({ crossAccount: true });
		if (taken) return { error: "taken" };
	}
	if (!save) return { available: true };
	if (host !== current) {
		const filter = scopedNewsletter(account, { _id: selected._id, archiveHost: current, "websiteDomain.host": null }, "_id");
		const update = host ? { $set: { archiveHost: host } } : { $unset: { archiveHost: 1 } };
		if (current) update.$addToSet = { pastHosts: current };
		try {
			const result = await Newsletter.updateOne(filter, update);
			if (!result.matchedCount) return { error: "changed" };
		} catch (error) {
			if (error?.code === 11000) return { error: "taken" };
			throw error;
		}
		revalidateArchive();
		revalidatePath("/", "layout");
	}
	return { host };
}

export async function prepareBlog(id, url, lang, options = {}) {
	const ctx = await context(id, "hotel-source", 4);
	if (!ctx || !["es","en"].includes(lang)) return { error: "access" };
	if (typeof url !== "string" || url.length > 500 || !/^https:\/\//i.test(url)) return { error: "source" };
	let source;
	try {
		const res = await fetch(hotelLive() ? "http://127.0.0.1:3186/hotel" : "http://127.0.0.1:3196/hotel", {
			method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(18000),
			headers: { "content-type": "application/json" }, body: JSON.stringify({ url }),
		});
		if (!res.ok) return { error: "source" };
		source = await res.json();
	} catch { return { error: "source" }; }
	try {
		const evidence = evidenceFor(source.text);
		if (!evidence.length) return { error: "source" };
		const topic = { type: "string", enum: evidence.map(x=>x.key) };
		const res = await fetch(workflowEndpoint(), {
			method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(95000),
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				model: "qwen3:1.7b", stream: false, think: false, keep_alive: 0,
				options: { temperature: 0, num_predict: 55, num_ctx: 1024, num_thread: 2 },
				format: { type: "object", properties: { first: topic, second: topic }, required: ["first","second"] },
				messages: [
					{ role: "system", content: guidePrompt },
					{ role: "user", content: JSON.stringify(evidence) }
				],
			}),
		});
		const selection = res.ok && JSON.parse((await res.json()).message.content);
		const guide = selection && guideFor(source.text, evidence, selection, lang, source.source);
		const story = guide && hotelStory(guide.story, source.text + " " + source.source);
		if (story) {
			const result = { story, source: source.source, excerpt: guide.excerpt };
			
			const {selected,account} = ctx;
			const filter = scopedNewsletter(account,{_id:selected._id},"_id");
			const hotel = await Newsletter.findOne(filter).select("timeZone name").lean();
			const today = toDateKey(new Date(),getPropertyTimeZone(hotel));
			const start = options.start || shiftDateKey(today,1);
			const step = options.step || 7;
			const city = options.city || source.design.city;
			const country = options.country || source.design.country;
			if (!readDateKey(start) || start<today || ![7,14,28].includes(step) ||
				(city && !validCity(city)) || typeof country!=="string" || (country && !/^[A-Z]{2}$/.test(country))) return {error:"dates"};
			const sources = await researchDestination(city,country,lang);
			const name = source.text.split(/ · |\s+[|–—-]\s+/)[0].trim();
			const plan = {...result, id:crypto.randomUUID(), approved:false, ...calendar({
				source, evidence, selection, lang, start, step, city, country, sources,
				name:/^(hotel|resort|hostal|villa) [\p{L}\p{N} &'’.–-]{2,52}$/iu.test(name)?name:new URL(source.source).hostname.replace(/^www\./,"")
			})};
			if (options.previous && typeof options.previous !== "string") return {error:"changed"};
			const saved = await Newsletter.updateOne({...filter,"hotelCalendar.id":options.previous || null},{$set:{hotelCalendar:plan}});
			return saved.matchedCount ? plan : {error:"changed"};
		}
	} catch { /* Nothing is saved on timeout or invalid output. */ }
	return { error: "model" };
}

export async function keepBlogPost(id, title, article) {
	if (!(await context(id, "hotel-post", 5))) return null;
	const result = await runDashboardAction("create_blog_draft", { newsletter: id, subject: title, content: article, publishTo: "web" });
	return result.output?.reviewUrl ?? null;
}

export async function approveCalendar(id, planId) {
	if (typeof planId !== "string") return false;
	const ctx = await context(id,"hotel-calendar",8);
	if (!ctx) return false;
	const filter = scopedNewsletter(ctx.account,{_id:ctx.selected._id},"_id");
	const saved = await Newsletter.updateOne({...filter,"hotelCalendar.id":planId},{$set:{"hotelCalendar.approved":true}});
	return Boolean(saved.matchedCount);
}
