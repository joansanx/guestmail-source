import { readCatalog } from "@/lib/catalog-store";
export const dynamic = "force-dynamic";
import { PageSite, getSiteMetadata } from "@/components/marketing/PagesSite";

export const metadata = getSiteMetadata("es", "home");

// guestmail: the landing page in Spanish. Its words are content/site/es/home.md.
export default async function LandingPageEs() {
	return <PageSite catalog={(await readCatalog()).rows.filter(row=>row.active)} lang="es" slug="home" />;
}
