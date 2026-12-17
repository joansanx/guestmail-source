"use server";

import { requireRole } from "@/lib/selected-newsletter";
import { workflowEndpoint } from "@/lib/automation-assistant";
import { isBlocked } from "@/lib/account-state";
import { isRateLimited } from "@/lib/rate-limit";
import { runDashboardAction } from "@/lib/actions/dashboard";
import { draftInput } from "@/lib/automation-assistant";
import { offerPlan, websiteCopy, validBrief } from "@/lib/website-copy";

export async function suggestWebsite(id, brief, language) {
	const { account, selected } = await requireRole("admin");
	const endpoint = workflowEndpoint();
	if (!endpoint || !selected || String(selected._id) !== id || isBlocked(account) || account.deletion?.requestedAt) return null;
	if (!validBrief(brief)) return null;
	if (await isRateLimited({ name: "website-assistant", key: String(account._id), window: "1 m", limit: 5 })) return null;
	try {
		const response = await fetch(endpoint, {
			method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(85000),
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				model: "qwen3:1.7b", stream: false, think: false, keep_alive: 0,
				options: { temperature: 0, num_predict: 180, num_ctx: 2048, num_thread: 1 },
				format: { type: "object", properties: { description: {type:"string"}, button: {type:"string"}, subscribed: {type:"string"} },
					required: ["description","button","subscribed"], additionalProperties: false },
				messages: [
					{ role: "system", content: "Write newsletter signup copy in " + (language === "es" ? "Spanish" : "English") + ". Address the guest directly. description: invite them to subscribe in one short sentence under 150 characters. button: two words to subscribe, max 24 characters. subscribed: thank them for subscribing in one short sentence. No invented facts, codes, prices, links or discounts." },
					{ role: "user", content: brief },
				],
			}),
		});
		if (!response.ok) return null;
		return websiteCopy(brief, JSON.parse((await response.json()).message.content));
	} catch {
		return null;
	}
}

export async function createOfferDraft(id, brief, language) {
	const { account, selected } = await requireRole("admin");
	const plan = offerPlan(brief, language);
	if (!workflowEndpoint() || !plan || !selected || String(selected._id) !== id || isBlocked(account) || account.deletion?.requestedAt) return null;
	if (await isRateLimited({ name: "offer-draft", key: String(account._id), window: "1 m", limit: 5 })) return null;
	const input = draftInput(id, {
		trigger: "tag", tag: "offer", hours: 0, name: plan.code + " · " + plan.subject,
		subject: plan.subject, body: plan.body,
	});
	const { output, failure } = await runDashboardAction("create_automation", input);
	return !failure && output.enabled === false ? output.id : null;
}
