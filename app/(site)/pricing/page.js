import { readCatalog } from "@/lib/catalog-store";
export const dynamic = "force-dynamic";
import { PageSite, getSiteMetadata } from "@/components/marketing/PagesSite";

export const metadata = getSiteMetadata("en", "pricing");

// guestmail: this page's words are content/site/en/pricing.md (components/marketing/PagesSite.jsx).
export default async function PricingPage() {
	return <PageSite catalog={(await readCatalog()).rows.filter(row=>row.active)} lang="en" slug="pricing" />;
}
