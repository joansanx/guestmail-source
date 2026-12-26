import "server-only";
import { after } from "next/server";
import { isSendingEnabled } from "@/lib/config";
import { upsertContact } from "@/lib/contacts";
import { getInbox } from "@/lib/inbox-links";
import { queueConfirmationEmail, queueWelcomeEmail } from "@/lib/sending";
import { notifySignup } from "@/lib/signup-notice";
import Contact from "@/models/Contact";

const RETURNING_STATUSES = ["unsubscribed", "dormant"];

// A signup from a form: the contact, then its confirmation or welcome email once the response is out. confirmReturning:
// someone who unsubscribed or went dormant confirms by email before they're back, even where new signups join at once,
// for forms on other sites, which a script can fill in with a stranger's address. sourceDomain: the site the form was on.
// firstName: cleaned already; a contact who had one keeps theirs. country: the visitor's (lib/countries.js).
// guestmail: the newsletter as upsertContact should see it for a signup anyone could have sent (a form on another site,
// a signups only key in a site's code): someone who left confirms by email before they're back.
export async function confirmingReturning(newsletter, email) {
	if (newsletter.requireConfirmation) return newsletter;
	const isReturning = await Contact.exists({ accountId: newsletter.accountId, newsletterId: newsletter._id, email, status: { $in: RETURNING_STATUSES } });
	return isReturning ? { ...newsletter, requireConfirmation: true } : newsletter;
}

export async function addSignup({ newsletter, email, source, sourceDomain = null, firstName = "", country = null, confirmReturning = false, consentNotice }) {
	const { accountId } = newsletter;
	const { contact, created } = await upsertContact({
		newsletter: confirmReturning ? await confirmingReturning(newsletter, email) : newsletter,
		email,
		source,
		resubscribe: true,
		consentNotice,
		profile: firstName ? { firstName } : {},
		country,
	});
	if (created && sourceDomain) await Contact.updateOne({ accountId, _id: contact._id }, { $set: { sourceDomain } });
	// guestmail: the owner hears of each new signup (lib/signup-notice.js).
	if (created) after(() => notifySignup({ newsletter, contact, sourceDomain }));

	const isPending = contact.status === "pending";
	if (isSendingEnabled() && (isPending || (created && contact.status === "active"))) {
		const queue = isPending ? queueConfirmationEmail : queueWelcomeEmail;
		after(() =>
			queue({ newsletter, contact }).catch((error) =>
				console.error(`[signup] Signup email for ${contact._id} failed:`, error.message)
			)
		);
	}
	return { isPending, inbox: isPending ? getInbox({ email, fromEmail: newsletter.fromEmail }) : null };
}
