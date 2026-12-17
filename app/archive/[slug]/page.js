import WebsiteHero from "@/components/WebsiteHero";
import { notFound } from "next/navigation";
import CardIssue from "@/components/CardIssue";
import { getSiteNotice } from "@/lib/archive-notice";
import ScriptJsonLd from "@/components/ScriptJsonLd";
import { countReaders, getArchiveNewsletter, listArchiveIssues } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { getHomeSeo, isHomeIndexed } from "@/lib/archive-seo";
import { getLandingCopy } from "@/lib/landing";
import { cn } from "@/lib/utils";

// The offer can expire between visits without a new publication.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) return {};
	// guestmail: a landing without issues yet stays out of search engines, so it never counts as an empty page.
	return { ...getHomeSeo(newsletter).metadata, ...(!isHomeIndexed(newsletter) && { robots: { index: false, follow: true } }) };
}

export default async function ArchivePage({ params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) notFound();

	const [issues, readers] = await Promise.all([
		listArchiveIssues(newsletter),
		countReaders(newsletter),
	]);
	const urls = getArchiveUrls(newsletter);
	const landing = getLandingCopy(newsletter);
	const pinned = issues.filter((issue) => issue.archivePinned);
	const latest = pinned.length > 0 ? null : issues[0];
	const rest = pinned.length > 0 ? issues.filter((issue) => !issue.archivePinned) : issues.slice(1);

	return (
		<>
			<ScriptJsonLd data={getHomeSeo(newsletter).jsonLd} />
			<ScriptJsonLd data={{"@context":"https://schema.org","@type":"Blog","@id":urls.siteIndex+"#blog",url:urls.siteIndex,name:newsletter.name,publisher:{"@id":getHomeSeo(newsletter).jsonLd["@id"]===urls.siteIndex+"#venue"?urls.siteIndex+"#venue":urls.siteIndex+"#organization",name:newsletter.name}}}/>
			<WebsiteHero newsletter={newsletter} landing={landing} notice={getSiteNotice(newsletter)} readers={readers} />

			{pinned.length > 0 && (
				<section style={{ "--stagger": 5 }} className={cn("mx-auto max-w-5xl px-5 animate-enter", rest.length === 0 && "pb-24")}>
					<h2 className="mb-6 text-sm font-medium text-muted-foreground">Featured</h2>
					<ol className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
						{pinned.map((issue, index) => (
							<li key={issue._id.toString()}>
								<CardIssue
									issue={issue}
									newsletter={newsletter}
									href={urls.post(issue.archiveSlug)}
									isEager={index === 0}
								/>
							</li>
						))}
					</ol>
				</section>
			)}

			{latest && (
				<section style={{ "--stagger": 5 }} className={cn("mx-auto max-w-5xl px-5 animate-enter", rest.length === 0 && "pb-24")}>
					<h2 className="mb-4 text-sm font-medium text-muted-foreground">{landing.labels.latest}</h2>
					<CardIssue
						issue={latest}
						newsletter={newsletter}
						href={urls.post(latest.archiveSlug)}
						isFeatured
						isEager
					/>
				</section>
			)}

			{issues.length === 0 && <p className="mx-auto max-w-md px-5 pb-24 text-center text-sm text-pretty text-muted-foreground">{landing.soon}</p>}

			{rest.length > 0 && (
				<section className="mx-auto max-w-5xl px-5 pt-20 pb-24">
					<h2 className="mb-6 border-b border-border/60 pb-4 text-sm font-medium text-muted-foreground">
						{landing.labels.all}
					</h2>
					<ol className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
						{rest.map((issue) => (
							<li key={issue._id.toString()}>
								<CardIssue issue={issue} newsletter={newsletter} href={urls.post(issue.archiveSlug)} />
							</li>
						))}
					</ol>
				</section>
			)}
		</>
	);
}
