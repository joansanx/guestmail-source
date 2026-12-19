"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {Button} from "@/components/ui/button";
import {approveCalendar, keepBlogPost} from "@/app/(app)/newsletters/website/editor/blog";
import {saveTheme} from "@/app/(app)/newsletters/actions";

export default function HotelCalendar({plan,site,run,locked,apply,fail}) {
	const [approved,setApproved]=useState(plan.approved);
	const [saved,setSaved]=useState({});
	const router=useRouter();
	const {background,text,accent}=plan.theme.lightColors;
	const t=(en,es)=>site.es?es:en;
	return <fieldset disabled={locked} data-no-translate id="hotel-calendar" className="grid min-w-0 gap-4 border-t pt-4 [overflow-wrap:anywhere]">
		<strong>{t("Editorial calendar","Calendario editorial")} · {plan.city || site.name} · {plan.country}</strong>
		<a className="underline" href={plan.source} target="_blank" rel="noreferrer">{plan.source}</a>
		<small>{plan.detected?t("Adapted palette and type style","Paleta y tipografía adaptadas"):t("Suggested style. No palette found.","Estilo sugerido. No se detectó una paleta.")}</small>
		<div className="grid gap-3 rounded-xl border p-4" style={{background,color:text}}>
			<h3 className="text-xl" style={{fontFamily:plan.theme.preset==="broadsheet"?"Georgia,serif":"system-ui"}}>{plan.posts[0].title}</h3>
			<p>{plan.story.description}</p>
			<span className="w-fit px-3 py-2" style={{background:accent,color:"#fff",borderRadius:plan.theme.radius==="none"?0:8}}>{plan.button}</span>
			<small>{plan.subscribed}</small>
		</div>
		<Button size="sm" variant="outline" type="button" disabled={saved.style} onClick={()=>run(async()=>{
			const res=await saveTheme(site.id,plan.theme);
			if(!res.ok)return fail();
			setSaved({...saved,style:true});router.refresh();
		})}>{saved.style?t("Style saved","Estilo guardado"):t("Apply style to blog and emails","Aplicar estilo a web y correos")}</Button>
		<Button size="sm" variant="outline" type="button" onClick={()=>{apply(plan.story.description,{button:plan.button,subscribed:plan.subscribed});setSaved({...saved,copy:true});}}>{saved.copy?t("Finish with Save changes","Termina con Guardar cambios"):t("Use introduction and signup copy","Usar introducción y textos de alta")}</Button>
		<details><summary className="cursor-pointer font-medium">{t("Welcome email","Correo de bienvenida")}</summary><strong>{plan.welcome.subject}</strong><p className="whitespace-pre-line">{plan.welcome.body}</p></details>
		<div className="grid gap-2"><strong>{t("Local sources to check","Fuentes locales para revisar")}</strong>
			{plan.sources.map(row=><a key={row.url} className="underline" href={row.url} target="_blank" rel="noreferrer">{row.excerpt}</a>)}
			{!plan.sources.length&&<small>{t("No verified local sources. Check city and country.","Sin fuentes locales verificadas. Revisa la ciudad y el país.")}</small>}
		</div>
		<div className="divide-y rounded-xl border">
			{plan.posts.map((post,i)=><details key={post.date} className="p-3">
				<summary className="cursor-pointer"><time className="text-xs text-muted-foreground">{post.date}</time><div className="font-medium">{post.title}</div></summary>
				<p className="my-3 whitespace-pre-line">{post.article}</p>
				<details className="mb-3"><summary className="cursor-pointer">{t("Newsletter","Boletín")}</summary><strong>{post.title}</strong><p className="whitespace-pre-line">{post.email}</p></details>
				{saved[i]?<a href={saved[i]} target="_blank" rel="noreferrer" className="underline">{t("Review draft","Revisar borrador")}</a>:<Button type="button" variant="outline" size="sm" onClick={()=>run(async()=>{
					const link=await keepBlogPost(site.id,post.title,post.article);
					if(!link)return fail();
					setSaved({...saved,[i]:link});
				})}>{t("Save article as draft","Guardar artículo como borrador")}</Button>}
			</details>)}
		</div>
		<small>{site.zone} · {t("Approval records your decision. Nothing is scheduled, published or sent.","La aprobación registra tu decisión. No se programa, publica ni envía nada.")}</small>
		<Button type="button" disabled={approved} onClick={()=>run(async()=>{
			if(await approveCalendar(site.id,plan.id))setApproved(true);else fail();
		})}>{approved?t("Calendar approved","Calendario aprobado"):t("Approve calendar","Aprobar calendario")}</Button>
	</fieldset>;
}
