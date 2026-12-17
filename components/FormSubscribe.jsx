"use client";

import { useActionState, useEffect } from "react";
import { Check, Loader2, MailOpen } from "lucide-react";
import { subscribe } from "@/app/archive/actions";
import NoticePrivacy from "@/components/NoticePrivacy";
import { Button } from "@/components/ui/button";
import { storeValue, subscribedKey } from "@/lib/storage";
import { cn } from "@/lib/utils";
import { SIGNUP_EVENT } from "@/lib/website-analytics";

// guestmail: labels, the venue's language for the website's landing (lib/landing.js). The offer's code shows once they join.
const DEFAULT_LABELS = { button: "Subscribe", placeholder: "you@example.com", subscribed: "You're in. The next issue lands in your inbox.", yourCode: "Your code" };

// notice: the privacy box to tick (components/NoticePrivacy.jsx), inside the form so the browser and the server ask for it.
export default function FormSubscribe({ newsletterSlug, notice, className, preview, labels = DEFAULT_LABELS }) {
	const [state, action, isPending] = useActionState(subscribe, null);

	useEffect(() => {
		if (!state?.ok) return;
		if (!state.pending) storeValue(subscribedKey(newsletterSlug), 1);
		window.dispatchEvent(new Event(SIGNUP_EVENT));
	}, [state, newsletterSlug]);

	const offerCode = state?.offer?.code ? (
		<p className="mt-3 flex items-center justify-center gap-2 text-sm">
			{labels.yourCode}: <code className="rounded-md bg-muted px-2 py-1 font-mono text-base font-semibold tracking-wider text-foreground">{state.offer.code}</code>
		</p>
	) : null;

	if (preview === "confirm") return <CardConfirmEmail email={labels.placeholder} />;
	if (state?.pending) {
		return (
			<>
				<CardConfirmEmail email={state.email} inbox={state.inbox} className={className} />
				{offerCode}
			</>
		);
	}

	if (state?.ok || preview === "success") {
		return (
			<div className={className}>
				<p role="status" className="flex min-h-12 break-words items-center justify-center gap-2 font-medium animate-enter">
					<span className="grid size-6 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
						<Check className="size-3.5 animate-icon-in" />
					</span>
					{labels.subscribed}
				</p>
				{offerCode}
			</div>
		);
	}

	return (
		<form action={preview ? undefined : action} inert={preview ? true : undefined} className={cn("w-full", className)}>
			<input type="hidden" name="newsletter" value={newsletterSlug} />
			<input type="hidden" name="noticeHash" value={notice?.hash ?? ""} />
			<div aria-hidden="true" className="absolute -left-[10000px] size-px overflow-hidden">
				<input type="text" name="website" tabIndex={-1} autoComplete="off" />
			</div>
			<div className="flex items-center gap-1.5 rounded-xl bg-background p-1.5 shadow-border transition-shadow duration-150 focus-within:shadow-border-hover focus-within:ring-3 focus-within:ring-ring/25">
				<input
					disabled={Boolean(preview)} type="email"
					name="email"
					required
					autoComplete="email"
					placeholder={labels.placeholder}
					aria-label="Email"
					className="h-9 min-w-0 flex-1 bg-transparent px-2.5 text-base outline-none placeholder:text-muted-foreground"
				/>
				<Button type="submit" disabled={isPending || Boolean(preview)} className="h-9 min-w-24 rounded-md px-4">
					{isPending ? <Loader2 className="animate-spin" /> : labels.button}
				</Button>
			</div>
			<NoticePrivacy disabled={Boolean(preview)} notice={notice} className="mt-3 text-left" />
			{state?.error && (
				<p role="alert" className="mt-2 text-sm text-destructive">
					{state.error}
				</p>
			)}
		</form>
	);
}

// Until they click the link, they get nothing: say so plainly and put their inbox one tap away. Amber over the page's
// own color, so it reads on every newsletter theme.
function CardConfirmEmail({ email, inbox, className }) {
	return (
		<div
			role="status"
			className={cn(
				"w-full rounded-2xl bg-[color-mix(in_oklab,var(--color-amber-500)_12%,var(--background))] p-5 text-left ring-1 ring-amber-500/30 animate-enter",
				className
			)}
		>
			<div className="flex items-start gap-3.5">
				<span className="relative grid size-10 shrink-0 place-items-center rounded-full bg-amber-500 text-white">
					<MailOpen className="size-5 animate-icon-in" aria-hidden="true" />
					<span className="absolute -top-0.5 -right-0.5 size-3 animate-pulse rounded-full bg-red-500 ring-2 ring-[color-mix(in_oklab,var(--color-amber-500)_12%,var(--background))]" />
				</span>
				<div className="min-w-0">
					<p className="font-semibold text-foreground">You&apos;re not subscribed yet</p>
					<p className="mt-1 text-sm leading-relaxed text-pretty text-foreground/75">
						Click the link we just sent to <strong className="font-semibold break-words text-foreground">{email}</strong>.
						Until you do, you won&apos;t get a single issue.
					</p>
				</div>
			</div>
			{inbox && (
				<Button asChild size="lg" className="mt-4 w-full">
					<a href={inbox.url} target="_blank" rel="noopener noreferrer">
						Open {inbox.name}
					</a>
				</Button>
			)}
			<p className="mt-3 text-xs text-foreground/60">Not in your inbox? Check Promotions or Spam.</p>
		</div>
	);
}
