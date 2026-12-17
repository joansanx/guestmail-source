import OfferWindow from "@/components/OfferWindow";
import { offerDeadline } from "@/lib/offer-expiry";
import { Check, Gift } from "lucide-react";
import AvatarNewsletter from "@/components/AvatarNewsletter";
import FormSubscribe from "@/components/FormSubscribe";
import LinksSocial from "@/components/LinksSocial";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function WebsiteHero({ newsletter, landing, notice, readers, preview }) {
	return (
			<section className="relative isolate overflow-hidden">
				<div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-dots" />
				<div className="mx-auto flex max-w-2xl flex-col items-center px-5 pt-16 pb-14 text-center sm:pt-24 sm:pb-20">
					<AvatarNewsletter
						newsletter={newsletter}
						size={72}
						className="rounded-2xl shadow-[0_8px_24px_-8px_rgb(0_0_0/0.25)] animate-enter"
					/>
					{landing.kicker && (
						<p style={{ "--stagger": 1 }} className="mt-6 text-sm font-medium tracking-wide text-muted-foreground uppercase animate-enter">
							{landing.kicker}
						</p>
					)}
					<h1 style={{ "--stagger": 1 }} className={cn("text-4xl font-theme-heading animate-enter sm:text-5xl", landing.kicker ? "mt-2" : "mt-6")}>
						{newsletter.name}
					</h1>
					{landing.about && (
						<p
							style={{ "--stagger": 2 }}
							className="mt-4 max-w-xl text-lg text-muted-foreground text-balance animate-enter"
						>
							{landing.about}
						</p>
					)}
					{landing.offer && (
						<OfferWindow end={offerDeadline(newsletter.signupForm?.offerUntil, newsletter)?.getTime()}>
						<div style={{ "--stagger": 3 }} className="mt-8 flex w-full max-w-md items-start gap-3 rounded-2xl bg-card p-4 text-left shadow-border animate-enter">
							<span className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-background">
								<Gift className="size-5" aria-hidden="true" />
							</span>
							<span className="flex flex-col">
								<span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{landing.offer.title}</span>
								<span className="text-base font-semibold text-pretty">{landing.offer.text}</span>
								<span className="text-sm text-muted-foreground">{landing.offer.note}</span>
							</span>
						</div>
						</OfferWindow>
					)}
					<div
						id={preview ? undefined : "subscribe"}
						style={{ "--stagger": 3 }}
						className={cn("w-full max-w-md scroll-mt-24 animate-enter", landing.offer ? "mt-3" : "mt-8")}
					>
						<FormSubscribe preview={preview} notice={notice} newsletterSlug={newsletter.slug} labels={landing.form} />
					</div>
					{landing.benefits.length > 0 && (
						<ul style={{ "--stagger": 4 }} className="mt-6 flex flex-col items-start gap-2 text-left text-sm text-muted-foreground animate-enter sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-5">
							{landing.benefits.map((benefit) => (
								<li key={benefit} className="flex items-center gap-1.5">
									<Check className="size-3.5 text-foreground" aria-hidden="true" /> {benefit}
								</li>
							))}
						</ul>
					)}
					<div style={{ "--stagger": 4 }} className="mt-4 flex flex-col items-center gap-4 animate-enter">
						{readers >= 100 && (
							<p className="text-sm text-muted-foreground tabular-nums">
								Join {formatNumber(readers)} readers. Free, unsubscribe anytime.
							</p>
						)}
						<LinksSocial links={newsletter.socialLinks} />
					</div>
				</div>
			</section>
	);
}
