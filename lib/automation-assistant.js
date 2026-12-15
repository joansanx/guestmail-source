import { z } from "zod";

// Only the hosted app and the isolated, sending-disabled preview have local inference.
export function workflowEndpoint(env = process.env) {
	if (env.GUESTMAIL_PREVIEW === "true") {
		return env.SENDING_ENABLED === "false" && env.MAILCHEAP_CLOUD !== "true" ? "http://127.0.0.1:11434/api/chat" : null;
	}
	return env.MAILCHEAP_CLOUD === "true" ? "http://127.0.0.1:11435/api/chat" : null;
}

export function usableCopy(text, { subject, body }) {
	if (typeof subject !== "string" || typeof body !== "string" || !subject.trim() || !body.trim()) return false;
	const clean = (s) => s.toLowerCase().replace(/[^\p{L}\d]/gu, "");
	if (/[\r\n]/.test(subject) || clean(body) === clean(text)) return false;
	return !/\b(?:env[ií]a (?:un |el )?correo|espera \d+|send (?:an? )?email|wait \d+|when someone|cuando (?:entre|llegue) una reserva|\d+ (?:hours?|horas?|days?|días?) (?:after|después))\b/i.test(subject + " " + body);
}

const plain = (length) => z.string().trim().min(1).max(length).refine((value) => !/[<>{}\[\]]|https?:|www\.|\]\(|@/i.test(value));
export const proposal = z.object({
	trigger: z.enum(["join", "booking", "tag"]),
	tag: z.string().trim().max(60),
	hours: z.number().int().min(0).max(720),
	name: plain(80),
	subject: plain(120),
	body: plain(1200),
}).strict();

export function draftInput(newsletter, input) {
	const { trigger, tag, hours, name, subject, body } = proposal.parse(input);
	if (trigger === "tag" && !tag) throw new Error("Missing tag");
	return {
		newsletter, name, trigger: { type: trigger, ...(trigger === "tag" && { tag }) },
		steps: [
			...(hours ? [{ id: "delay", type: "wait", amount: hours, unit: "hours" }] : []),
			{ id: "message", type: "email", subject, content: body },
		],
	};
}

export function readRequest(text) {
	if (typeof text !== "string" || text.trim().length < 8 || text.length > 700) return null;
	const q = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
	if (/whatsapp|sms|zapier|slack|cancel|checkout|check.out|antes de|salida|cumple|birthday|before|semanal|cada |weekly|google|sheets|despues de (la )?(llegada|estancia)|si no|if |minut|segundo correo|dos correos|recordatorio adicional|\d+[.,]\d+/.test(q)) return null;
	if (/@|https?:|www\.|\d[\d ()+-]{6,}\d|\b(?:\d+ (?:emails|correos)|two emails|second email|another email|dos emails|otro correo|otro email|un segundo|sin enviar|do not send|no enviar|no envies|only if|solo si|only for|solo para|siempre que|y despues|next week|next day|al dia siguiente|media hora|half an hour|later today|al mediodia|this evening|horas? antes)\b|\d+:\d+|[-+]\d|\d+\s*(?:min\b|weeks?\b|semanas?\b|months?\b|meses?\b|am\b|pm\b)/.test(q)) return null;
	const durations = q.replace(/\b(un|una|one|an?|dos|two|tres|three) (?=horas?\b|hours?\b|dias?\b|days?\b)/g, (_, word) => /dos|two/.test(word) ? "2 " : /tres|three/.test(word) ? "3 " : "1 ");
	const waits = [...durations.matchAll(/\b(\d+)\s*(horas?|hours?|h|dias?|days?|d)\b/g)];
	if (waits.length > 1 || (!waits.length && /\b(horas?|hours?|dias?|days?|semanas?|weeks?|espera|wait|manana|tomorrow)\b/.test(q.replace(/hora de llegada/g, "")))) return null;
	const hours = waits.length ? Number(waits[0][1]) * (waits[0][2].startsWith("d") ? 24 : 1) : null;
	if (hours > 720 || hours === 0 || /\b(?:semanas?|weeks?|tomorrow|manana|at noon|tonight)\b/.test(q)) return null;
	const tag = text.match(/\b(?:etiqueta|tag)\s+["“']([^"”'\n]{1,60})["”']/iu)?.[1] ??
		text.match(/\b(?:the |a )?([\p{L}\d_-]+)\s+tag\b(?!\s+[\p{L}\d_-]+\s+is\b)(?!\s+["“'])/iu)?.[1] ??
		text.match(/\b(?:etiqueta|tag)\s+([\p{L}\d_-]+)(?![\p{L}\d_-])/iu)?.[1];
	if (tag && (!/^[\p{L}\d_ -]{1,60}$/u.test(tag) || /^(?:a|the|is|se|es|add|added|de|to|con|when|gets|has|named|called)$/i.test(tag))) return null;
	if (/\b(?:tag|etiqueta)\b/.test(q) && !tag) return null;
	if ([Boolean(tag), /reserv|booking/.test(q), /suscri|apunt|\balta\b|registr|subscrib|join|\bsigns?[ -]?up\b/.test(q)].filter(Boolean).length !== 1) return null;
	const trigger = tag ? "tag" : /reserv|booking/.test(q) ? "booking" :  /suscri|apunt|\balta\b|registr|subscrib|join|\bsigns?[ -]?up\b/.test(q) ? "join" : null;
	if (!trigger || /\b(check.in|cancelacion|mañana|manana|a las|at \d|cada|excepto|unless|si (el|la|tiene|es|hay|son)|cuando falten|luego envia|then send)\b/.test(q)) return null;
	return { trigger, hours: hours ?? 0, tag: tag ?? "" };
}
