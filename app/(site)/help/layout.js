import ScriptJsonLd from "@/components/ScriptJsonLd";
import TranslateReference from "@/components/TranslateReference";
import NavHelp from "@/components/NavHelp";
import { ArticleUpsell } from "@/components/SiteExtensions";
import { getAppUrl, isCloud } from "@/lib/config";
import { getHelpGroups } from "@/lib/help";

export const metadata = {
	title: { default: "Help", template: "%s · GuestMail help" },
	description: "How GuestMail works, in plain words: your newsletter, contacts, writing and sending, and your account.",
};

export default function HelpLayout({ children }) {
	return (
		<div
			data-layout="help"
			className="mx-auto grid max-w-(--site-width) grid-cols-1 gap-6 px-4 py-6 sm:px-6 md:grid-cols-[12.5rem_minmax(0,1fr)] md:gap-12 md:py-10 lg:px-8"
		>
			<ScriptJsonLd data={{"@context":"https://schema.org","@type":"WebSite","@id":getAppUrl()+"/#website",name:"GuestMail AI",url:getAppUrl(),publisher:{"@type":"Organization","@id":getAppUrl()+"/#organization",name:"GuestMail AI"}}}/>
			<TranslateReference />
			<aside className="min-w-0 md:sticky md:top-24 md:self-start">
				<NavHelp groups={getHelpGroups()} />
			</aside>
			<main className="min-w-0 pb-24">
				{children}
				{isCloud() && ArticleUpsell && <ArticleUpsell />}
			</main>
		</div>
	);
}
