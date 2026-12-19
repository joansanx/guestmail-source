"use client";

import HotelSetup from "@/components/HotelSetup";
import { suggestedEnd, offerDeadline } from "@/lib/offer-expiry";
import { offerPlan } from "@/lib/website-copy";
import { createOfferDraft, suggestWebsite } from "@/app/(app)/newsletters/website/editor/assistant";
import { Sparkles } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, ChevronLeft, Monitor, Moon, Smartphone, Sun } from "lucide-react";
import { saveWebsite } from "@/app/(app)/newsletters/actions";
import WebsiteHero from "@/components/WebsiteHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { parseSocialLinks } from "@/lib/social";
import { getThemeVariables, resolveTheme } from "@/lib/themes";

export default function FormWebsiteEditor({ ai, site, landing, notice, readers }) {
	const [language, setLanguage] = useState(landing.language);
	const [confirmed, setConfirmed] = useState(false);
	const [until, setUntil] = useState("");
	const [bundle, setBundle] = useState(false);
	const [workflow, setWorkflow] = useState(null);
	const [brief, setBrief] = useState("");
	const plan = bundle ? offerPlan(brief, language) : null;
	const [idea, setIdea] = useState(null);
	const [busy, generate] = useTransition();
	const [saved, setSaved] = useState({
		offerUntil: site.offerUntil, offerCode: "", offerText: "", description: site.description ?? "", socialLinks: (site.socialLinks ?? []).join("\n"),
		button: site.websiteTexts?.button ?? "", subscribed: site.websiteTexts?.subscribed ?? "",
	});
	const [draft, setDraft] = useState(saved);
	const [view, setView] = useState("home");
	const [phone, setPhone] = useState(false);
	const [dark, setDark] = useState(false);
	const [preview, setPreview] = useState(false);
	const [pending, start] = useTransition();
	const [message, setMessage] = useState("");
	const dirty = Object.keys(saved).some((key) => draft[key] !== saved[key]);
	const links = parseSocialLinks(draft.socialLinks);
	const theme = resolveTheme(site.theme);
	const mode = dark ? "dark" : "light";
	const { "color-scheme": colorScheme, ...variables } = getThemeVariables({ ...theme, isDefault: false, isAdaptive: false }, mode);

	useEffect(() => {
		if (!dirty) return;
		const warn = (event) => { event.preventDefault(); event.returnValue = ""; };
		window.addEventListener("beforeunload", warn);
		return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);

	function field(key) {
		return { name: key, value: draft[key], onChange: (event) => {
			setDraft({ ...draft, [key]: event.target.value });
			setMessage("");
		} };
	}

	function save() {
		if (links.error) return setMessage(links.error);
		start(async () => {
			try {
				const clean = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, value.trim()]));
				const result = await saveWebsite(site.id, { ...clean, changeExpiry: clean.offerUntil !== saved.offerUntil, offerCode: clean.offerCode !== saved.offerCode ? clean.offerCode : "", socialLinks: links.links });
				if (result.error) return setMessage(result.error);
				clean.socialLinks = links.links.join("\n");
				setDraft(clean);
				setSaved(clean);
				setMessage("Changes saved");
			} catch {
				setMessage("Could not save. Try again.");
			}
		});
	}

	const cutoff = offerDeadline(draft.offerUntil, {timeZone: site.zone});
	const copy = {
		...landing, ...(cutoff && cutoff <= new Date() ? { offer: null } : draft.offerText && { offer: { title: landing.language === "es" ? "Consigue tu descuento" : "Get your discount", text: draft.offerText } }), about: draft.description.trim() || landing.about,
		form: { ...landing.form, button: draft.button.trim() || landing.form.button, subscribed: draft.subscribed.trim() || landing.form.subscribed },
	};

	return (
		<div className="fixed inset-0 z-50 flex flex-col bg-background text-foreground">
			<header className="flex items-center justify-between gap-2 border-b px-3 py-3 sm:px-6">
				<Button asChild variant="ghost" size="sm">
					<Link href="/newsletters/website" onClick={(event) => { if (dirty || pending) { event.preventDefault(); setMessage("Save or discard your changes before leaving."); } }}>
						<ChevronLeft /> Website
					</Link>
				</Button>
				<strong className="hidden truncate text-sm md:block" data-no-translate>{site.name}</strong>
				<div className="flex items-center gap-1">
					<Button size="sm" variant="outline" className="md:hidden" onClick={() => setPreview(!preview)}>{preview ? "Edit" : "Preview"}</Button>
					{dirty && <Button size="sm" variant="ghost" disabled={pending} onClick={() => { setDraft(saved); setMessage(""); }}>Discard</Button>}
					<Button size="sm" disabled={!dirty || pending} onClick={save}>Save</Button>
				</div>
			</header>
			{message && <p role="status" className="border-b bg-muted p-2 text-center text-sm">{message}</p>}
			<div className="flex min-h-0 flex-1">
				<aside className={(preview ? "hidden md:block " : "") + "w-full overflow-y-auto border-r p-6 md:w-80 lg:w-96"}>
					<h1 className="text-xl font-semibold">Edit website</h1>
					<p className="mt-2 text-sm text-muted-foreground">Saving updates your published website immediately.</p>
					{site.setup && <HotelSetup site={site} disabled={busy || pending} apply={(description, copy = {}) => setDraft(current => ({...current, description, ...copy}))} />}
					{ai && <section className="mt-5 grid gap-3 rounded-xl border bg-muted/40 p-4 text-sm">
						<label className="grid gap-2 font-semibold">
							<span className="flex items-center gap-2"><Sparkles className="size-4" />GuestMail AI</span>
							<Textarea name="brief" disabled={busy || pending} maxLength={400} value={brief} onChange={(e) => { setUntil(suggestedEnd(e.target.value)); setBrief(e.target.value); setIdea(null); }}
								placeholder="Invite guests to subscribe for weekend offers." />
						</label>
						<label className="flex items-center gap-2"><input type="checkbox" checked={bundle} disabled={busy || pending} onChange={(e) => { setBundle(e.target.checked); setIdea(null); }} />Include a direct booking offer</label>
						<p className="text-xs text-muted-foreground">Leave out personal data. For an offer, include one whole percentage, such as 10%.</p>
						{bundle && <p className="text-xs">Try “Offer 10% off from 1 to 30 June 2027, weekdays only, code JUNE”. Check the last day below. Your booking engine must enforce all redemption conditions.</p>}
						{bundle && <select aria-label="Draft language" className="rounded border bg-background p-2" disabled={busy || pending} value={language} onChange={(e) => { setLanguage(e.target.value); setIdea(null); }}>
							<option value="en">English</option><option value="es">Español</option>
						</select>}
						{bundle && brief && (!plan || plan.text.length > 120) && <p role="alert">Check the percentage, code and dates. Keep the offer within 120 characters.</p>}
						<Button disabled={busy || pending || brief.trim().length < 5 || (bundle && (!plan || plan.text.length > 120))} onClick={() => generate(async () => {
							setIdea(null);
							setMessage("");
							setConfirmed(false);
							const result = await suggestWebsite(site.id, brief, bundle ? language : landing.language, bundle).catch(() => null);
							if (result) setIdea(result);
							else setMessage("No draft available. Check your request or try again later.");
						})}>{busy ? "Writing…" : "Draft with AI"}</Button>
						{idea && <>
							<div data-no-translate className="grid gap-2 break-words rounded-lg bg-background p-3">
								<p>{idea.description}</p><strong>{idea.button}</strong><p>{idea.subscribed}</p>
							</div>
							{plan ? <div className="grid gap-3">
								<strong>Offer and discount code</strong>
								<p data-no-translate>{plan.text} · {plan.code}</p>
								<label className="grid gap-1">Last day of the offer
									<Input type="date" name="expiry" value={until} disabled={pending} onChange={(e) => { setUntil(e.target.value); setConfirmed(false); }} />
								</label>
								<span data-no-translate>{site.zone}</span>
								<p className="text-xs">The offer and its emails stop at midnight after this date. Leave blank for no expiry.</p>
								<strong>Welcome email</strong>
								<div data-no-translate><b>{idea.email.subject}</b><p className="mt-2">{idea.email.welcome}</p><p className="mt-2">{plan.text}</p><p>{plan.label} · {plan.code}</p></div>
								<strong>Offer tag → Welcome email · Off</strong>
								<p className="text-xs">Check the code in your booking engine. Saving replaces the current signup offer with this shared code. The email stays off until you activate the automation.</p>
								<label className="flex items-start gap-2"><input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />I checked the offer, dates, conditions and email.</label>
								<Button disabled={!confirmed || pending || busy || Boolean(workflow)} onClick={() => start(async () => {
									const id = await createOfferDraft(site.id, brief, language, idea.email, until).catch(() => null);
									if (!id) return setMessage("Could not create the automation. Check your drafts.");
									setWorkflow(id);
									setDraft({ ...draft, description: idea.description, button: idea.button, subscribed: idea.subscribed, offerUntil: until, offerCode: plan.code, offerText: plan.text });
									setIdea(null);
									setView("home");
									setMessage("Automation saved off. Save to apply the website and offer.");
								})}>Create draft and apply</Button>
							</div> : <Button disabled={pending || busy} onClick={() => {
								setDraft({ ...draft, ...idea });
								setIdea(null);
								setMessage("");
								setView("home");
							}}>Apply to draft</Button>}
						</>}
					</section>}
					{workflow && <div className="mt-4 grid gap-2 rounded-xl border p-3 text-sm">
						<Link className="underline" target="_blank" href={"/automations/" + workflow}>Review automation</Link>
						<p>Discard only resets website edits. The automation remains off.</p>
					</div>}
					<fieldset disabled={pending} className="mt-6 grid gap-5 text-sm font-medium">
						{draft.offerCode && <strong data-no-translate>{draft.offerText} · {draft.offerCode}</strong>}
						{(landing.offer || draft.offerCode) && <label className="grid gap-1">Last day of the offer
							<Input type="date" disabled={Boolean(draft.offerCode)} {...field("offerUntil")} />
							<span data-no-translate>{site.zone}</span>
							<span className="text-xs text-muted-foreground">Extending the website offer does not extend an existing email automation.</span>
						</label>}
						<label className="grid gap-2">Description<Textarea rows={4} maxLength={200} {...field("description")} /></label>
						<label className="grid gap-2">Subscribe button<Input maxLength={24} placeholder={landing.form.button} {...field("button")} /></label>
						<label className="grid gap-2">Message after signup<Textarea maxLength={120} rows={2} placeholder={landing.form.subscribed} {...field("subscribed")} /></label>
						<label className="grid gap-2">Social links<Textarea rows={3} placeholder="https://instagram.com/…" {...field("socialLinks")} /></label>
					</fieldset>
					<div className="mt-6 flex items-center justify-between border-t pt-5 text-sm">
						<Link className="flex items-center gap-1 underline" href="/newsletters/design" onClick={(e) => { if (dirty || pending) { e.preventDefault(); setMessage("Save or discard your changes before leaving."); } }}>Design <ArrowUpRight className="size-4" /></Link>
						<span data-no-translate>{theme.name}</span>
					</div>
				</aside>
				<section className={(preview ? "flex " : "hidden md:flex ") + "min-w-0 flex-1 flex-col bg-muted/50"}>
					<div className="flex flex-wrap items-center justify-center gap-1 p-3">
						{[["home", "Home"], ["success", "Signed up"], ["confirm", "Confirming"]].map(([key, label]) => (
							<Button key={key} size="sm" variant={view === key ? "outline" : "ghost"} aria-pressed={view === key} onClick={() => setView(key)}>
								{view === key && <Check />} {label}
							</Button>
						))}
						<Button variant="ghost" className="hidden md:flex" size="icon" aria-label="Mobile preview" aria-pressed={phone} onClick={() => setPhone(!phone)}>{phone ? <Monitor /> : <Smartphone />}</Button>
						<Button variant="ghost" size="icon" aria-label="Dark preview" aria-pressed={dark} onClick={() => setDark(!dark)}>{dark ? <Sun /> : <Moon />}</Button>
					</div>
					<div data-no-translate key={view} className={(phone ? "max-w-[390px] " : "max-w-5xl ") + "mx-auto mb-4 w-full flex-1 overflow-y-auto break-words rounded-2xl bg-background text-foreground shadow-border"}
						style={{ ...variables, colorScheme, fontFamily: "var(--theme-font-body, inherit)" }}>
						<div inert><WebsiteHero newsletter={{ ...site, socialLinks: links.links ?? [] }} landing={copy} notice={notice} readers={readers} preview={view} /></div>
					</div>
				</section>
			</div>
		</div>
	);
}
