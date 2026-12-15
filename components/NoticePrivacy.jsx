import { cn } from "@/lib/utils";

// guestmail: the first layer of data protection information under a subscribe form (lib/venue-legal.js getPrivacyNotice),
// as a box the person ticks to accept the privacy policy: who is responsible, what for, that they have rights, and the
// link to the rest. It goes inside the form, so the browser asks for the tick and the server checks it
// (lib/consent-proof.js). disabled: the owner's preview in the panel.
export default function NoticePrivacy({ notice, className, disabled = false }) {
	if (!notice) return null;
	return (
		<label className={cn("flex items-start gap-2 text-[11px] leading-relaxed text-pretty text-muted-foreground", className)}>
			<input type="checkbox" name="consent" value="yes" required disabled={disabled} className="mt-0.5 size-3.5 shrink-0 accent-foreground" />
			<span>
				{notice.accept}{" "}
				{notice.more.href ? (
					<a href={notice.more.href} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-foreground">
						{notice.more.label}
					</a>
				) : (
					notice.more.label
				)}
				. {notice.text}
			</span>
		</label>
	);
}
