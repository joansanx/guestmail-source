import FormAddNewsletter from "@/components/FormAddNewsletter";
import MenuNewsletter from "@/components/MenuNewsletter";
import { areSalesPaused, getSenderDomain, isCloud } from "@/lib/config";
import { isPlacesConfigured } from "@/lib/google-places";
import { newsletterLimit, toNewsletterOption } from "@/lib/newsletters";
import { findAccountDomains } from "@/lib/sender";
import { getSelectedNewsletter } from "@/lib/selected-newsletter";

// The newsletter menu, under the logo in the sidebar and in the phone's top bar: the user's newsletters, then those shared
// with them. Add a newsletter adds one of their own.
export default async function NavNewsletter({ isCompact }) {
	const { ownAccount, newsletters, ownCount, selected, savedId } = await getSelectedNewsletter();
	// The Add a newsletter form shows the shared address it will send from.
	const sharedDomain = getSenderDomain();
	const limit = newsletterLimit(ownAccount);
	const isAtLimit = limit !== null && ownCount >= limit;
	const domains = isAtLimit || sharedDomain ? [] : await findAccountDomains(ownAccount._id);
	const startsFrom = selected && !selected.team && (selected.fromName || selected.postalAddress) ? selected.name : null;

	return (
		<MenuNewsletter
			newsletters={newsletters.map(toNewsletterOption)}
			selectedId={selected ? String(selected._id) : null}
			savedId={savedId}
			isCompact={isCompact}
			isAtLimit={isAtLimit}
			limit={limit}
			offerPaidAccount={isCloud() && !areSalesPaused()}
			addForm={
				<FormAddNewsletter
					sharedDomain={sharedDomain}
					domains={domains.map(({ domain }) => domain)}
					startsFrom={startsFrom}
					isAtLimit={isAtLimit}
					limit={limit}
					isVenue={isCloud() && isPlacesConfigured()}
				/>
			}
		/>
	);
}
