"use server";

import { revalidatePath } from "next/cache";
import { runDashboardAction } from "@/lib/actions/dashboard";
import { isBlocked } from "@/lib/account-state";
import { draftInput, proposal, readRequest, usableCopy, workflowEndpoint } from "@/lib/automation-assistant";
import { isRateLimited } from "@/lib/rate-limit";
import { requireRole } from "@/lib/selected-newsletter";

import { examples, messages } from "@/lib/assistant-copy";
import spanish from "@/lib/i18n/es/screens";

const properties = {
	subject: { type: "string" }, body: { type: "string" },
};

export async function prepareWorkflow(newsletter, text) {
	const { selected, account } = await requireRole("admin");
	const endpoint = workflowEndpoint();
	if (!endpoint || !selected ||
		String(selected._id) !== newsletter || isBlocked(account) || account.deletion?.requestedAt) return { error: "access" };
	const constraints = readRequest(text);
	if (!constraints) return { error: "scope" };
	if (await isRateLimited({ name: "workflow-assistant", key: String(account._id), window: "1 m", limit: 5 })) return { error: "limit" };
	if (constraints.trigger === "booking" && !selected.venue?.kind) return { error: "venue" };
	const es = !/\b(?:en ingl[eé]s|in english)\b/i.test(text) && /\breserv(?:a|as|ar|en|e)\b|etiqueta|suscri|correo|env[ií]a|cuando|alta|apunt|español|in spanish|registro/i.test(text);
	const index = examples.findIndex(([, en]) => (es ? spanish[en] : en) === text.trim());
	let plan;
	try {
		let copy;
		if (index >= 0) {
			const [name, subject, body] = messages[index].map((line) => es ? spanish[line] : line);
			copy = { name, subject, body };
		} else {
			const response = await fetch(endpoint, {
				method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(85000),
				headers: { "content-type": "application/json" },
				body: JSON.stringify({
					model: "qwen3:1.7b", stream: false, think: false, keep_alive: 0,
					options: { temperature: 0, num_predict: 150, num_ctx: 2048, num_thread: 1 },
					format: { type: "object", properties, required: Object.keys(properties), additionalProperties: false },
					messages: [
						{ role: "system", content: es ? `Redacta en español un correo de hotel listo para enviar al huésped. Solo escribe asunto y cuerpo, sin firma ni nombres. No menciones plazos internos. Ejemplo: para pedir la hora de llegada escribe {"subject":"Tu llegada","body":"Gracias por reservar. ¿A qué hora tienes previsto llegar?"}.` : `Write a brief guest email in English for a hotel. Only subject and body. No signatures, names or scheduling details. Example for arrival time: {"subject":"Your arrival","body":"Thank you for booking. What time do you plan to arrive?"}.` },
						{ role: "user", content: es ? "Escribe directamente al huésped de tú. No repitas la instrucción ni el horario. Petición: " + text : "Address the guest directly. Do not repeat the instruction or timing. Request: " + text },
					],
				}),
			});
			if (!response.ok) return { error: "busy" };
			const { subject, body } = JSON.parse((await response.json()).message.content);
			if (!usableCopy(text, { subject, body })) return { error: "copy" };
			copy = { name: subject.slice(0, 80), subject, body };
		}
		plan = proposal.parse({ ...copy, ...constraints });
		if (es && !/\b(el|la|los|con|para|de|tu|su|gracias|por|que|nos|te|en)\b/i.test(plan.body)) return { error: "scope" };
	} catch {
		return { error: "busy" };
	}
	const { output, failure } = await runDashboardAction("create_automation", draftInput(newsletter, plan));
	if (failure) return { error: "save", message: failure.message };
	if (output.enabled !== false) throw new Error("Unexpected automation state");
	revalidatePath("/automations");
	return { id: output.id, ...plan };
}
