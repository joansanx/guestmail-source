"use client";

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

export default function FormWebsiteEditor({ site, landing, notice, readers }) {
	const [saved, setSaved] = useState({
		description: site.description ?? "", socialLinks: (site.socialLinks ?? []).join("\n"),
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
				const result = await saveWebsite(site.id, { ...clean, socialLinks: links.links });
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

	const copy = {
		...landing, about: draft.description.trim() || landing.about,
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
					<fieldset disabled={pending} className="mt-6 grid gap-5 text-sm font-medium">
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
