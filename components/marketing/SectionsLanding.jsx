import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Hotel, Utensils } from "lucide-react";
import { DEMO_ICONS, DEMO_PANELS, FEATURE_VISUALS } from "@/components/marketing/DemoLanding";
import GalleryTemplates from "@/components/marketing/GalleryTemplates";
import { PanelTab } from "@/components/TabsPage";
import { Button } from "@/components/ui/button";
import IconBrand, { AGENTS } from "@/components/IconBrand";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { areSalesPaused } from "@/lib/config";
import { DEMO_TABS, getDemo } from "@/lib/marketing/landing-demo";
import { DEMO_VENUES, listLandingTemplates } from "@/lib/marketing/landing-templates";
import { PLANS, getPrice, getIntervalTerms } from "@/lib/plans";
import { cn } from "@/lib/utils";

// guestmail: the sections of the public site (the landing and the pricing page, in each language). Their words come
// from the page's Markdown file, as lib/marketing/content-render.js reads its sections; strings are the few words of
// the markup itself (lib/marketing/site-pages.js). Server components: the only script they ship is the demo's tabs
// (components/TabsPage.jsx) and the gallery's filter and dialog (components/marketing/GalleryTemplates.jsx), and every tab's
// panel and every card is in the HTML. The landing's sections are centered; the pricing page's stay as they were.
const WIDTH = "mx-auto w-full max-w-(--site-width) px-4 sm:px-6 lg:px-8";
const HEADING = "font-display text-3xl leading-[1.1] font-[480] tracking-[-0.02em] text-balance sm:text-4xl";
const CARD = "rounded-xl bg-card shadow-border";
const TEXT = "max-w-2xl text-[15px] leading-6 text-pretty text-muted-foreground";
const CENTERED = "mx-auto text-center";
// The landing's sections under the sticky header when the header's links lead to them.
const ANCHORED = "scroll-mt-20";
const LINKS = "[&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-foreground";
const CODE = "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-foreground";
// A feature's link to its help article, on a line of its own under its words.
const HELP_LINK = "[&_a]:mt-2 [&_a]:block [&_a]:w-fit [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4";

// A paragraph or a list item of a content file, already HTML: the repository's own files, never a visitor's words.
function Html({ as: Tag = "p", html, className }) {
	return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ButtonsStart({ strings, pricingHref, className }) {
	return (
		<div className={cn("flex flex-wrap items-center gap-3", className)}>
			<Button asChild size="lg" className="rounded-full px-5">
				<Link href="/signin">
					{strings.start} <ArrowRight data-icon="inline-end" />
				</Link>
			</Button>
			{pricingHref && (
				<Button asChild size="lg" variant="outline" className="rounded-full px-5">
					<Link href={pricingHref}>{strings.seePricing}</Link>
				</Button>
			)}
		</div>
	);
}

// Keep the headline in sync with the translated page title.
export function SectionHero({ lang, title, lead, strings }) {
	const separator = lang === "es" ? " para " : " for ";
	const [intro, venues] = title.split(separator);
	const [hotel, ...rest] = (venues ?? "").split(" ");
	return (
		<section data-product-hero="" className="relative isolate px-4 pt-12 text-center sm:pt-20">
			<div aria-hidden="true" className="absolute inset-0 -z-10 mx-auto max-w-6xl bg-dots [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_50%_0%,black,transparent_72%)]" />
			<h1 className="font-display mx-auto max-w-6xl text-[clamp(2.3rem,5.25vw,4.25rem)] leading-[1.02] font-[540] tracking-[-0.045em] text-balance">
				{venues ? <>
				<span className="block">{intro}</span>{" "}
				{lang === "es" ? "para" : "for"}{" "}
				<span className="whitespace-nowrap"><Hotel aria-hidden="true" className="mr-[0.21em] inline-block size-[0.76em] translate-y-[-0.07em] rounded-[0.2em] bg-[#ffdf19] p-[0.12em] align-middle text-neutral-950 shadow-md" /><span className="bg-[linear-gradient(transparent_62%,var(--border)_62%,var(--border)_92%,transparent_92%)]">{hotel}</span></span>{" "}
				{rest.join(" ")}
				</> : title}
			</h1>
			<Html html={lead} className="mx-auto mt-5 max-w-[28rem] text-[17px] leading-8 text-balance text-muted-foreground" />
			<Button asChild size="lg" className="mt-8 h-[42px]! rounded-lg px-5">
				<Link href="/signin">{strings.start} <ArrowRight data-icon="inline-end" /></Link>
			</Button>
			<nav className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm underline decoration-muted-foreground/50 underline-offset-4">
				<Link href={lang==="es"?"/help/hotels?lang=es":"/help/hotels"}>{lang==="es"?"Guía para hoteles":"Hotel guide"}</Link>
				<Link href={lang==="es"?"/help/changelog?lang=es":"/help/changelog"}>{lang==="es"?"Novedades":"What’s new"}</Link>
			</nav>
			{areSalesPaused() && <p className="mt-3 text-xs text-muted-foreground">{strings.salesBand.split(".")[0]}.</p>}
		</section>
	);
}

export function SectionDemo({ section, strings, lang, price, strip }) {
	const demo = getDemo(lang);
	return (
		<section aria-labelledby="demo" className="mx-auto mt-10 w-full max-w-[1042px] min-w-0 px-3 sm:px-6">
			<h2 id="demo" className="sr-only scroll-mt-20">{section.title}</h2>
			<Tabs defaultValue="automations" className="min-w-0 gap-8">
				<TabsList className="mx-auto flex h-auto max-w-full flex-wrap justify-center gap-1 rounded-2xl bg-foreground/5 p-1 group-data-horizontal/tabs:h-auto md:rounded-full">
					{section.items.map(({ title }, index) => {
						const value = DEMO_TABS[index];
						const Icon = DEMO_ICONS[value];
						return (
							<TabsTrigger key={value} value={value} className="h-9 flex-none gap-2 rounded-full px-2.5 text-xs data-active:shadow-sm sm:px-4 sm:text-sm">
								<Icon aria-hidden="true" />{title}
							</TabsTrigger>
						);
					})}
				</TabsList>
				{section.items.map(({ title, html }, index) => {
					const Panel = DEMO_PANELS[DEMO_TABS[index]];
					return (
						<PanelTab key={title} value={DEMO_TABS[index]} className="relative flex min-w-0 flex-col">
							<Panel demo={demo} />
							<details data-demo-note="" className="mt-5 text-center text-xs text-muted-foreground">
								<summary className="cursor-pointer">{strings.demo.note}</summary>
								<Html html={html} className={`${TEXT} ${CENTERED} ${LINKS} ${CODE} mt-2`} />
							</details>
						</PanelTab>
					);
				})}
			</Tabs>
			<div className="mt-4 flex flex-col items-center gap-4 text-center">
				<Html html={section.paragraphs[0]} className="text-[15px] leading-6 text-muted-foreground [&_a]:font-medium [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4" />
				<ul className="flex justify-center gap-3">
					{AGENTS.map(({ id, name }) => (
						<li key={id}>
							<Link href={`/docs/mcp#${id}`} title={name} aria-label={name} className="block rounded-lg transition-transform hover:-translate-y-1">
								<IconBrand brand={id} className="size-9" />
							</Link>
						</li>
					))}
				</ul>
				<Html html={price} className={`${TEXT} mt-8`} />
				<p className={TEXT}>
					<Html as="span" html={strip} />{" "}
					<a href={`#${strings.anchors.demos}`} className="font-medium text-foreground underline underline-offset-4">{strings.seeDemos}</a>
				</p>
			</div>
		</section>
	);
}

// The gallery of designs as the demo venues would send them: the section's first paragraph above it, its second, that
// the venues are made up, under it.
export function SectionTemplates({ section, strings, lang }) {
	const [line, note] = section.paragraphs;
	return (
		<section id={strings.anchors.templates} className={`${WIDTH} ${ANCHORED} flex flex-col items-center gap-8`}>
			<div className="flex flex-col items-center gap-3 text-center">
				<h2 className={HEADING}>{section.title}</h2>
				<Html html={line} className={`${TEXT} ${LINKS}`} />
			</div>
			<GalleryTemplates templates={listLandingTemplates(lang)} strings={strings.templates} />
			<Html html={note} className="max-w-2xl text-center text-xs text-pretty text-muted-foreground" />
		</section>
	);
}

// A card per h3, one per demo venue (DEMO_VENUES, in its order): its icon, the word Demo, its line and a way to its
// website. Then the section's paragraph, on what subscribing there does.
export function SectionDemos({ section, strings }) {
	return (
		<section id={strings.anchors.demos} className={`${WIDTH} ${ANCHORED} flex flex-col items-center gap-8`}>
			<h2 className={`${HEADING} text-center`}>{section.title}</h2>
			<ul className="grid w-full grid-cols-1 gap-6 md:grid-cols-2">
				{section.items.map(({ title, html }, index) => {
					const venue = DEMO_VENUES[index];
					const Icon = venue.kind === "hotel" ? Hotel : Utensils;
					return (
						<li key={title} className={`${CARD} flex flex-col overflow-hidden`}>
							<div className="mx-auto mt-6 flex items-center gap-2 rounded-full bg-teal-50 px-4 py-2 text-xs font-semibold tracking-wide text-teal-900 uppercase">
								<Icon size={18} aria-hidden="true" />{strings.demoVenue.label}
							</div>
							<div className="flex flex-1 flex-col items-center gap-3 p-6 text-center">
								<h3 className="text-xl font-semibold tracking-tight">{title}</h3>
								<Html html={html} className="text-[15px] leading-6 text-pretty text-muted-foreground" />
								<Button asChild size="lg" className="mt-2 rounded-full px-5">
									<a href={venue.url} aria-label={`${strings.demoVenue.visit}: ${title}`}>
										{strings.demoVenue.visit} <ArrowUpRight data-icon="inline-end" />
									</a>
								</Button>
							</div>
						</li>
					);
				})}
			</ul>
			<Html html={section.paragraphs[0]} className={`${TEXT} text-center ${LINKS}`} />
		</section>
	);
}

// A card per h3, with its small screen on top, in the section's order (FEATURE_VISUALS).
export function SectionFeatures({ section, strings, lang }) {
	const demo = getDemo(lang);
	return (
		<section className={`${WIDTH} flex flex-col gap-8`}>
			<div className="flex flex-col items-center gap-2 text-center">
				<h2 className={HEADING}>{section.title}</h2>
				<p className="text-xs text-muted-foreground">{strings.demo.note}</p>
			</div>
			<ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{section.items.map(({ title, html }, index) => {
					const Visual = FEATURE_VISUALS[index];
					return (
						<li key={title} className={`${CARD} flex min-w-0 flex-col gap-4 p-3`}>
							<Visual demo={demo} />
							<div className="flex flex-col gap-1.5 px-1 pb-1">
								<h3 className="font-semibold tracking-tight">{title}</h3>
								<Html html={html} className={`text-sm leading-6 text-pretty text-muted-foreground ${HELP_LINK}`} />
							</div>
						</li>
					);
				})}
			</ul>
		</section>
	);
}

// On a dark band: its first paragraph, then a tile per item, each an assistant doing one thing with the tool it uses
// (the item's bold name, its words, its code), then the paragraphs that lead on.
export function SectionAgents({ section }) {
	const [text, ...more] = section.paragraphs;
	return (
		<section className={WIDTH}>
			<div className="flex flex-col gap-8 rounded-2xl bg-foreground p-6 text-background sm:p-10">
				<div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
					<h2 className={HEADING}>{section.title}</h2>
					<Html html={text} className="text-[15px] leading-6 text-pretty text-background/70" />
				</div>
				<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{section.list.map((html) => (
						<Html
							key={html}
							as="li"
							html={html}
							className="flex flex-col gap-2 rounded-xl bg-background/[0.06] p-4 text-[15px] leading-6 ring-1 ring-background/10 [&_code]:mt-auto [&_code]:w-fit [&_code]:rounded-md [&_code]:bg-background/10 [&_code]:px-2 [&_code]:py-1 [&_code]:font-mono [&_code]:text-[13px] [&_strong]:text-xs [&_strong]:font-medium [&_strong]:text-background/60"
						/>
					))}
				</ul>
				{more.map((html) => (
					<Html key={html} html={html} className="mx-auto max-w-2xl text-center text-sm text-pretty text-background/70 [&_a]:text-background [&_a]:underline [&_a]:underline-offset-4" />
				))}
			</div>
		</section>
	);
}

// The same plans whatever the size of the list, each billed for a quarter at a time. The table is drawn from the plans
// themselves; the file's {{plans}} is the same table, for the page's twin in Markdown.
export function SectionPricing({ catalog, section, title = section.title, strings, lang, headingLevel: Heading = "h2", isCentered = false }) {
	const { plans } = strings;
	const number = new Intl.NumberFormat(strings.locale);
	const price = (value) => (lang === "en" ? `$${number.format(value)}` : `${number.format(value)} USD`);
	return (
		<section className={`${WIDTH} flex flex-col gap-6`}>
			<Heading className={cn(HEADING, isCentered && "text-center")}>{title}</Heading>
			{section.paragraphs.map((html) => (
				<Html key={html} html={html} className={cn(TEXT, LINKS, isCentered && CENTERED)} />
			))}
			<div className={CARD}>
				<table className="w-full text-left text-sm tabular-nums">
					<thead className="text-xs text-muted-foreground">
						<tr className="border-b border-border/60">
							<th className="px-4 py-3 font-medium">{plans.plan}</th>
							<th className="px-4 py-3 font-medium">{plans.emails}</th>
							<th className="hidden px-4 py-3 font-medium sm:table-cell">{plans.contacts}</th>
							<th className="px-4 py-3 text-right font-medium">{catalog ? (lang==="es"?"Total por periodo":"Total per period") : plans.perMonth}</th>
							{!catalog && <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">{plans.perQuarter}</th>}
						</tr>
					</thead>
					<tbody className="divide-y divide-border/60">
						{catalog?.length===0 && <tr><td className="p-4" colSpan={4}>{lang==="es"?"No hay planes disponibles.":"No plans available."}</td></tr>}
						{(catalog ?? PLANS).map((plan) => (
							<tr key={plan.id}>
								<th scope="row" className="px-4 py-3 font-medium">
									{plan.name}
									{catalog && <small className="block font-normal">{plan.newsletters} {lang==="es"?"boletines":"newsletters"}</small>}
								</th>
								<td className="px-4 py-3">
									{number.format(plan.emailsPerMonth)}
									<span className="block text-xs text-muted-foreground sm:hidden">
										{plans.upTo} {number.format(plan.subscribers)} {plans.contactsShort}
									</span>
								</td>
								<td className="hidden px-4 py-3 sm:table-cell">
									{plans.upTo} {number.format(plan.subscribers)}
								</td>
								<td className="px-4 py-3 text-right font-medium">{catalog ? plan.periods.map(term=><div key={term}>{plan.discounts?.[term]>0 && <small className="mr-1">−{plan.discounts[term]}%</small>}{price(getPrice(plan,term))} / {getIntervalTerms(term).months} {lang==="es"?(term==="month"?"mes":"meses"):(term==="month"?"month":"months")}</div>) : price(plan.monthlyPrice)}</td>
								{!catalog && <td className="hidden px-4 py-3 text-right text-muted-foreground sm:table-cell">{price(getPrice(plan, "quarter"))}</td>}
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
				{section.list.map((html) => (
					<li key={html} className="flex items-center gap-2">
						<Check className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
						<Html as="span" html={html} />
					</li>
				))}
			</ul>
			<ButtonsStart strings={strings} className={cn(isCentered && "justify-center")} />
		</section>
	);
}

// A section of plain words: its heading, its paragraphs and its list.
export function SectionText({ section }) {
	return (
		<section className={`${WIDTH} flex flex-col gap-4`}>
			<h2 className={HEADING}>{section.title}</h2>
			{section.paragraphs.map((html) => (
				<Html key={html} html={html} className={`${TEXT} ${LINKS}`} />
			))}
			{section.list.length > 0 && (
				<ul className={`${TEXT} flex list-disc flex-col gap-1.5 pl-5 ${LINKS}`}>
					{section.list.map((html) => (
						<Html key={html} as="li" html={html} />
					))}
				</ul>
			)}
		</section>
	);
}

// The page's last word: its heading, its paragraph and the way in.
export function SectionClosing({ section, strings, pricingHref }) {
	return (
		<section className={`${WIDTH} flex flex-col items-center gap-5 text-center`}>
			<h2 className={HEADING}>{section.title}</h2>
			{section.paragraphs.map((html) => (
				<Html key={html} html={html} className={`${TEXT} ${LINKS}`} />
			))}
			<ButtonsStart strings={strings} pricingHref={pricingHref} className="justify-center" />
		</section>
	);
}

// Answers that open in place, with the browser's own details element: no script, and each answer is in the page
// whether it's open or not. The page's structured data repeats them word for word (getStructuredData).
export function ListFaq({ faq }) {
	return (
		<div className={`${CARD} divide-y divide-border/60`}>
			{faq.map(({ q, a }) => (
				<details key={q} className="group px-4">
					<summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 [&::-webkit-details-marker]:hidden">
						<h3 className="font-medium">{q}</h3>
						<ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180" aria-hidden="true" />
					</summary>
					<p className="max-w-3xl pb-4 text-[15px] leading-6 text-pretty text-muted-foreground">{a}</p>
				</details>
			))}
		</div>
	);
}

export function SectionFaq({ faq, strings, isCentered = false }) {
	return (
		<section className={`${WIDTH} flex flex-col gap-6`}>
			<h2 className={cn(HEADING, isCentered && "text-center")}>{strings.faq}</h2>
			<div className={cn(isCentered && "mx-auto w-full max-w-3xl")}>
				<ListFaq faq={faq} />
			</div>
		</section>
	);
}
