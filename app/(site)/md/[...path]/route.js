import { readCatalog } from "@/lib/catalog-store";
import { respondTwin } from "@/lib/marketing/content-render";

// guestmail: every public page's twin in Markdown. /pricing.md is rendered here, as /md/pricing (proxy.js).
export async function GET(request, { params }) {
	const segments=(await params).path;
	const catalog=["pricing","index"].includes(segments.at(-1)) ? await readCatalog() : null;
	return respondTwin(segments,catalog?.revision ? catalog.rows.filter(row=>row.active) : undefined);
}
