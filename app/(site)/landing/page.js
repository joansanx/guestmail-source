import { readCatalog } from "@/lib/catalog-store";
export const dynamic = "force-dynamic";
import { PageSite, getSiteMetadata } from "@/components/marketing/PagesSite";

export const metadata = getSiteMetadata("en", "home");

// guestmail: the hosted version's home for visitors who aren't signed in (proxy.js shows it at /). Its words are
// content/site/en/home.md.
export default async function LandingPage() {
	return <PageSite catalog={(await readCatalog()).rows.filter(row=>row.active)} lang="en" slug="home" />;
}
