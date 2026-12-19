"use client";
import HotelCalendar from "./HotelCalendar";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { chooseBlog, keepBlogPost, prepareBlog } from "@/app/(app)/newsletters/website/editor/blog";

export default function HotelSetup({ site, apply, disabled }) {
	const router = useRouter();

	const [host, setHost] = useState(site.archiveHost || null);
	const [label, setLabel] = useState(host?.split(".")[0] || site.slug);
	const [shared, setShared] = useState(Boolean(host));
	const [url, setUrl] = useState(site.plan?.source || "");
	const [plan,setPlan]=useState(site.plan);
	const [options,setOptions]=useState({step:7});
	const t=(en,es)=>site.es?es:en;
	const [language, setLanguage] = useState(site.es ? "es" : "en");
	const [result, setResult] = useState(null);
	const [review, setReview] = useState("");
	const [message, setMessage] = useState("");
	const [busy, start] = useTransition();
	const [applied, setApplied] = useState(false);
	const locked = disabled || busy;
	const guest = site.preview ? "/archive/" + site.slug : "https://" + site.slug + ".theguestmail.com/";
	const prefix = site.preview && !label.startsWith("preview-") && !["brisa-lenta-demo","hotel-faro-demo"].includes(label) ? "preview-" : "";
	const errors = {
		dates:t("Check date, city and country code.","Revisa la fecha, la ciudad y el código de país."),
		access: "Check your permissions or try again in a minute.",
		invalid: "Choose a non-reserved name with 3–63 letters, digits or hyphens.",
		taken: "This address is taken.",
		changed: "Review the current domain in Website settings.",
		source: "Use a public HTTPS page without tracking parameters. We could not read enough text.",
		model: "No usable draft yet. Try again or choose another page.",
	};
	function run(task) {
		setMessage("");
		start(async () => {
			try { await task(); } catch { setMessage(errors.access); }
		});
	}
	function address(save) {
		run(async () => {
			const res = await chooseBlog(site.id, shared ? label : null, host, save);
			if (res.error) return setMessage(errors[res.error]);
			if (!save) return setMessage("Available now. Save to claim it.");
			setHost(res.host);
			setMessage("Address saved.");
			router.refresh();
		});
	}
	return <section id="hotel-setup" className="mt-5 grid gap-4 rounded-xl border bg-background p-4 text-sm">
		<h2 className="flex items-center gap-2 font-semibold"><Globe size={16}/> {"Your hotel blog"}</h2>
		{site.enabled ? <a className="break-all underline underline-offset-4" href={host ? "https://" + host + "/" : guest} target="_blank" rel="noreferrer">{host || guest} ↗</a> : <Link className="underline" href="/newsletters/website">{"Website off. Manage visibility"}</Link>}
		{!site.custom && <fieldset className="grid gap-2" disabled={locked}>
			<select className="rounded-lg border bg-background p-2" aria-label={"Blog address"} value={shared ? "hotel" : "guest"} onChange={e=>{setShared(e.target.value==="hotel");setMessage("");}}>
				<option value="hotel">myhotel.blog</option><option value="guest">GuestMail</option>
			</select>
			{shared ? <label className="flex items-center gap-1">{prefix}<Input aria-label={"Subdomain"} maxLength={63} value={label} onChange={e=>{setLabel(e.target.value.toLowerCase());setMessage("");}}/>.myhotel.blog</label> : <small className="break-all">{guest}</small>}
			<div className="flex flex-wrap gap-2">
				{shared && <Button size="sm" variant="outline" type="button" onClick={()=>address(false)}>{"Check name"}</Button>}
				<Button size="sm" type="button" onClick={()=>address(true)}>{"Save address"}</Button>
			</div>
			{host && <small>{"Changing the address retires the previous link."}</small>}
		</fieldset>}
		<fieldset disabled={locked} className="grid gap-3 border-t pt-4">
			<label className="grid gap-2"><strong className="flex items-center gap-2"><Sparkles size={16}/>{"Start from your hotel website"}</strong>
				<Input type="url" placeholder="https://hotel.example" maxLength={500} value={url} onChange={e=>{setUrl(e.target.value);setMessage("");setResult(null);}}/>
			</label>
			<select aria-label={"Article language"} className="rounded-lg border bg-background p-2" value={language} onChange={e=>{setLanguage(e.target.value);setResult(null);}}>
				<option value="en">English</option><option value="es">Español</option>
			</select>
			{site.setup && <div data-no-translate className="grid min-w-0 gap-2">
				<label>{t("City (optional)","Ciudad (opcional)")}<Input maxLength={60} placeholder={plan?.city} onChange={e=>setOptions({...options,city:e.target.value.trim()})}/></label>
				<label>{t("Country code (optional)","Código de país (opcional)")}<Input maxLength={2} placeholder={plan?.country||"ES"} onChange={e=>setOptions({...options,country:e.target.value.toUpperCase()})}/></label>
				<label>{t("First issue (default tomorrow)","Primera entrega (mañana por defecto)")}<Input type="date" onChange={e=>setOptions({...options,start:e.target.value})}/></label>
				<select aria-label={t("Frequency","Frecuencia")} className="rounded-lg border bg-background p-2" onChange={e=>setOptions({...options,step:Number(e.target.value)})}>{[7,14,28].map(n=><option key={n} value={n}>{t("Every ","Cada ")+n+t(" days"," días")}</option>)}</select>
			</div>}
			<Button type="button" disabled={!url.trim()} onClick={()=>run(async()=>{
				if(plan && !window.confirm(t("Replace the current calendar and its approval?","¿Sustituir el calendario actual y su aprobación?")))return;
				const data = await prepareBlog(site.id, url.trim(), language,{...options,previous:plan?.id});
				if (data.error) return setMessage(errors[data.error]);
				if(data.posts)return setPlan(data);
				setResult(data);setReview("");setApplied(false);
			})}>{"Prepare my blog with AI"}</Button>
			<small>{site.setup?t("Five issues, a welcome email and a blog design. No images.","Cinco entregas, un correo de bienvenida y el diseño del blog. Sin imágenes."):"Review the introduction and first post. Nothing is published automatically."}</small>
		</fieldset>
		<p role="status" className="empty:hidden">{busy ? "Working…" : message}</p>
		{plan && <HotelCalendar key={plan.id} plan={plan} site={site} apply={apply} run={run} locked={locked} fail={()=>setMessage(errors.access)}/>}
		{result && <div className="grid gap-3 border-t pt-4 break-words">
			<details><summary className="cursor-pointer">{"Check the source"}</summary><a className="break-all underline" href={result.source} target="_blank" rel="noreferrer">{result.source}</a><p>{result.excerpt}</p></details>
			<p>{result.story.description}</p>
			<Button variant="outline" type="button" disabled={locked||applied} onClick={()=>{apply(result.story.description);setApplied(true);}}>{applied?"Introduction applied · Save changes":"Use introduction in editor"}</Button>
			<h3 className="text-lg font-semibold">{result.story.title}</h3>
			<p className="whitespace-pre-line">{result.story.article}</p>
			{review ? <a className="underline" href={review} target="_blank" rel="noreferrer">{"Review article draft"} ↗</a> :
			<Button type="button" disabled={locked} onClick={()=>run(async()=>{
				const link = await keepBlogPost(site.id,result.story.title,result.story.article);
				if (link) setReview(link); else setMessage(errors.access);
			})}>{"Save article as draft"}</Button>}
		</div>}
	</section>;
}
