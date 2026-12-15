// guestmail: cap request bytes while reading, including chunked uploads and false Content-Length headers.
export async function readRequestBody(request, maxBytes) {
	const tooLarge = () => Object.assign(new Error("Body is too large"), { status: 413 });
	if (Number(request.headers.get("content-length")) > maxBytes) {
		await request.body?.cancel().catch(() => {});
		throw tooLarge();
	}
	if (!request.body) return Buffer.alloc(0);
	const reader = request.body.getReader();
	const chunks = [];
	let size = 0;
	try {
		while (true) {
			const { done, value } = await reader.read();
			if (done) break;
			size += value.byteLength;
			if (size > maxBytes) {
				await reader.cancel().catch(() => {});
				throw tooLarge();
			}
			chunks.push(value);
		}
		return Buffer.concat(chunks, size);
	} finally {
		reader.releaseLock();
	}
}
