import { getConfigProblems, isCloud } from "./lib/config.js";

// Runs once when a server starts, before it takes requests. Builds skip it, so they need no secrets.
export function register() {
	const problems = getConfigProblems();
	if (problems.length > 0) throw new Error(`GuestMail can't start. ${problems.join(" ")}`);
	// guestmail: the cloud runs behind Cloudflare, which appends to X-Forwarded-For (lib/rate-limit.js getClientIp).
	if (isCloud() && !process.env.CLIENT_IP_HEADER) {
		console.warn("[config] CLIENT_IP_HEADER isn't set: per-visitor limits read the address the visitor sends. Behind Cloudflare, set it to cf-connecting-ip.");
	}
}
