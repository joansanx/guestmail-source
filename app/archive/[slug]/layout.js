import { notFound } from "next/navigation";
import { getSiteNotice } from "@/lib/archive-notice";
import FooterArchive from "@/components/FooterArchive";
import HeaderArchive from "@/components/HeaderArchive";
import ProviderSubscribe from "@/components/ProviderSubscribe";
import ScriptBotId from "@/components/ScriptBotId";
import ScriptWebsiteAnalytics from "@/components/ScriptWebsiteAnalytics";
import ScriptWebsiteCode from "@/components/ScriptWebsiteCode";
import StyleTheme from "@/components/StyleTheme";
import { countReaders, getArchiveNewsletter } from "@/lib/archive-data";
import { getArchiveUrls } from "@/lib/archive-hosts";
import { BOTID_WEBSITE, isBotIdEnabled } from "@/lib/bot-check";
import { getAppHost, getSharedDomain } from "@/lib/config";
import { getVenueLanguage } from "@/lib/venue-legal";
import { getLandingCopy } from "@/lib/landing";
import { getOwnDomain, getWebsiteAnalytics } from "@/lib/website-analytics";

export default async function ArchiveLayout({ children, params }) {
	const newsletter = await getArchiveNewsletter((await params).slug);
	if (!newsletter) notFound();

	const readers = await countReaders(newsletter);
	const { index, host } = getArchiveUrls(newsletter);
	const domains = { sharedDomain: getSharedDomain(), appHost: getAppHost() };
	const analytics = getWebsiteAnalytics(newsletter, { host, ...domains });
	const ownDomain = getOwnDomain(newsletter, domains);
	const pitch = {
		name: newsletter.name,
		slug: newsletter.slug,
		imageUrl: newsletter.imageUrl,
		description: newsletter.description,
		notice: getSiteNotice(newsletter),
	};

	const landing = getLandingCopy(newsletter);

	return (
		<ProviderSubscribe newsletter={pitch} readers={readers} labels={landing.labels} form={landing.form}>
			<link rel="alternate" type="application/rss+xml" href={index.replace(/\/$/,"")+"/rss.xml"} />
			<StyleTheme theme={newsletter.theme} />
			{isBotIdEnabled() && <ScriptBotId protect={BOTID_WEBSITE} />}
			{analytics && <ScriptWebsiteAnalytics analytics={analytics} />}
			{newsletter.customCode && ownDomain && <ScriptWebsiteCode ownDomain={ownDomain} />}
			{/* guestmail: the language the venue writes in. The <html> tag is the app's one root layout's and says "en" on every page. */}
			<div lang={getVenueLanguage(newsletter)} className="flex min-h-dvh flex-col">
				<HeaderArchive newsletter={newsletter} indexHref={index} />
				<main className="flex-1">{children}</main>
				<FooterArchive newsletter={newsletter} indexHref={index} />
			</div>
		</ProviderSubscribe>
	);
}
