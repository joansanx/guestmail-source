import { cookies } from "next/headers";
import { hotelLive, hotelPreview, reviewEnabled } from "@/lib/hotel-setup";
import { getPropertyTimeZone } from "@/lib/time-zone";
import { workflowEndpoint } from "@/lib/automation-assistant";
import FormWebsiteEditor from "@/components/FormWebsiteEditor";
import { countReaders } from "@/lib/archive-data";
import { getSiteNotice } from "@/lib/archive-notice";
import { getLandingCopy } from "@/lib/landing";
import { getSettingsPage } from "@/lib/settings-page";
import { getThemeFonts, resolveTheme } from "@/lib/themes";
import { getFontFaceCss } from "@/lib/theme-fonts";
import { serialize } from "@/lib/serialize";

export const metadata = { title: "Website editor" };

export default async function WebsiteEditorPage() {
	const { newsletter } = await getSettingsPage({ section: "website" });
	const { _id, name, imageUrl, description, socialLinks, websiteTexts, theme } = newsletter;
	const css = getFontFaceCss(getThemeFonts(resolveTheme(theme)));
	return (
		<>
			<style dangerouslySetInnerHTML={{ __html: css }} />
			<FormWebsiteEditor ai={Boolean(workflowEndpoint())} key={String(_id)}
				site={serialize({ id: String(_id), ...((hotelPreview() || hotelLive()) && {
					kind:newsletter.venue?.kind, bookingUrl:newsletter.venue?.bookingUrl, hasReviews:Boolean(newsletter.venue?.placeId), plan: newsletter.hotelCalendar, setup: true, preview: hotelPreview(), reviewEnabled: reviewEnabled(), es: (await cookies()).get("locale")?.value === "es", slug: newsletter.slug,
					archiveHost: newsletter.archiveHost, enabled: newsletter.archiveEnabled,
					custom: Boolean(newsletter.websiteDomain?.host || (newsletter.archiveHost && !newsletter.archiveHost.endsWith(".myhotel.blog"))),
				}), zone: getPropertyTimeZone(newsletter), offerUntil: newsletter.signupForm?.offerUntil ?? "", name, imageUrl, description, socialLinks, websiteTexts, theme })}
				landing={getLandingCopy({ ...newsletter, description: "", websiteTexts: null })}
				notice={getSiteNotice(newsletter)} readers={await countReaders(newsletter)} />
		</>
	);
}
