import { createHash } from "node:crypto";

export function hashNotice(text) {
	return createHash("sha256").update(text).digest("hex").slice(0, 24);
}
