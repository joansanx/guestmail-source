"use server";

import { requireRole } from "@/lib/selected-newsletter";
import { workflowEndpoint } from "@/lib/automation-assistant";
import { isBlocked } from "@/lib/account-state";
import { isRateLimited } from "@/lib/rate-limit";
import { runDashboardAction } from "@/lib/actions/dashboard";
import { draftInput } from "@/lib/automation-assistant";
import { welcomePlan, offerPlan, websiteCopy, validBrief } from "@/lib/website-copy";

export async function suggestWebsite(id, brief, language, bundle = false) {
	const { account, selected } = await requireRole("admin");
	const endpoint = workflowEndpoint();
	if (!endpoint || !selected || String(selected._id) !== id || isBlocked(account) || account.deletion?.requestedAt) return null;
	if (!validBrief(brief)) return null;
	if (await isRateLimited({ name: "website-assistant", key: String(account._id), window: "1 m", limit: 5 })) return null;
	try {
		const terms = bundle && offerPlan(brief, language);
		if (bundle && (!terms || terms.text.length > 120)) return null;
		const topic = language === "es"
			? "Da la bienvenida a quien acaba de suscribirse al boletín del hotel. Invita a planear su próxima escapada. Todavía no ha reservado."
			: "Welcome a new hotel newsletter subscriber. Invite them to plan their next getaway. They have not booked yet.";
		const fields = bundle ? ["description", "button", "subscribed", "subject", "welcome"] : ["description", "button", "subscribed"];
		const response = await fetch(endpoint, {
			method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(85000),
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				model: "qwen3:1.7b", stream: false, think: false, keep_alive: 0,
				options: { temperature: 0, num_predict: 320, num_ctx: 2048, num_thread: 1 },
				format: { type: "object", properties: Object.fromEntries(fields.map((field) => [field, {type:"string"}])),
					required: fields, additionalProperties: false },
				messages: bundle ? [
					{ role: "system", content: language === "es"
						? "Escribe en español al huésped de tú. Redacta el texto de alta y un correo de bienvenida breve y cálido. La oferta se añade aparte. Omite cifras y condiciones."
						: "Write in English directly to a hotel guest. Draft signup copy and a short warm welcome email. The offer is attached separately. Omit all numbers and terms." },
					{ role: "user", content: language === "es" ? "Invita a reservar directamente." : "Invite direct bookings." },
					{ role: "assistant", content: JSON.stringify(language === "es"
						? {description:"Suscríbete para recibir nuestras propuestas de viaje.", button:"Suscribirme", subscribed:"Gracias por suscribirte.", subject:"Te damos la bienvenida", welcome:"Gracias por acompañarnos. Cuando elijas tus fechas, reserva directamente con nosotros. Estaremos encantados de recibirte."}
						: {description:"Subscribe for news about your next stay.", button:"Subscribe", subscribed:"Thanks for joining.", subject:"Welcome to our newsletter", welcome:"Thanks for joining us. When you have your dates in mind, book directly with us. We look forward to welcoming you."}) },
					{ role: "user", content: topic },
				] : [
					{ role: "system", content: "Write newsletter signup copy in " + (language === "es" ? "Spanish" : "English") + ". Address the guest directly. description: invite them to subscribe in one short sentence under 150 characters. button: two words to subscribe, max 24 characters. subscribed: thank them for subscribing in one short sentence. No invented facts, codes, prices, links or discounts." },
					{ role: "user", content: brief },
				],
			}),
		});
		if (!response.ok) return null;
		const { subject, welcome, ...copy } = JSON.parse((await response.json()).message.content);
		// This form signs up a reader. Never imply a reservation was made.
		if (bundle) {
			copy.button = language === "es" ? "Suscribirme" : "Subscribe";
			copy.subscribed = language === "es" ? "Gracias por suscribirte." : "Thanks for joining.";
		}
		const site = websiteCopy(bundle ? "" : brief, copy);
		if (!bundle || !site) return site;
		const email = { subject, welcome: typeof welcome === "string" ? welcome.replace(/\s+/g, " ").trim() : "", terms: terms.text };
		return welcomePlan(brief, language, email) ? { ...site, email } : null;
	} catch {
		return null;
	}
}

export async function createOfferDraft(id, brief, language, email, offerUntil) {
	const { account, selected } = await requireRole("admin");
	const plan = welcomePlan(brief, language, email);
	if (!workflowEndpoint() || !plan || !selected || String(selected._id) !== id || isBlocked(account) || account.deletion?.requestedAt) return null;
	if (await isRateLimited({ name: "offer-draft", key: String(account._id), window: "1 m", limit: 5 })) return null;
	const input = draftInput(id, {
		trigger: "tag", tag: "offer", hours: 0, name: plan.code + " · " + plan.subject,
		subject: plan.subject, body: plan.body,
	});
	if (offerUntil) input.offerUntil = offerUntil;
	const { output, failure } = await runDashboardAction("create_automation", input);
	return !failure && output.enabled === false ? output.id : null;
}
