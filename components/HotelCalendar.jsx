"use client";
import {useState,useEffect} from "react";
import {useRouter} from "next/navigation";
import {Button} from "@/components/ui/button";
import {hotelConversion} from "@/lib/hotel-conversion";
import {hotelReviewOptions,approveCalendar, keepBlogPost, calendarProgress} from "@/app/(app)/newsletters/website/editor/blog";
import {saveTheme} from "@/app/(app)/newsletters/actions";

export default function HotelCalendar({plan:initial,site,run,locked,apply,fail}) {
	const [plan,setPlan]=useState(initial);

	const reviewed=plan.posts.filter(p=>p.review?.status==="ready").length;
	const pending=!plan.approved&&site.reviewEnabled&&reviewed<plan.posts.length;
	const [reviews,setReviews]=useState(null);
	const [selected,setSelected]=useState({});
	const language=plan.lang||(plan.button==="Recibir la guía"?"es":"en");
	const [approved,setApproved]=useState(plan.approved);
	const [saved,setSaved]=useState({});
	const router=useRouter();
	const {background,text,accent}=plan.theme.lightColors;
	const t=(en,es)=>site.es?es:en;
	const [running,setRunning]=useState(Boolean(initial.until));
	const [issue,setIssue]=useState(initial.problem);
	useEffect(()=>{
		if(!running)return;
		let stopped=false,timer;
		async function check(){
			try{
				const data=await calendarProgress(site.id,initial.id);
				if(stopped)return;
				if(data.posts)setPlan(current=>({...current,posts:data.posts,welcome:data.welcome,position:data.position}));
				setIssue(data.error);
				if(data.busy)timer=setTimeout(check,7000);
				else setRunning(false);
			}catch{if(!stopped){setRunning(false);setIssue("retry");}}
		}
		timer=setTimeout(check,4500);
		return ()=>{stopped=true;clearTimeout(timer);};
	},[running,site.id,initial.id]);
	function researchAll(short=false){
		run(async()=>{
			const data=await calendarProgress(site.id,plan.id,true,short);
			setIssue(data.error);setRunning(Boolean(data.busy));
		});
	}
	const reasons={
		conflicting_place:t("The sources identify different places.","Las fuentes identifican lugares diferentes."),
		insufficient_evidence:t("The editor needs more evidence.","El revisor necesita más pruebas."),
		claims:t("Check figures, links or commercial claims.","Revisa cifras, enlaces o promesas comerciales."),
		hold:t("The editor held this version.","El revisor ha retenido esta versión."),
		retry:t("The text could not be processed.","No se pudo procesar el texto.")
	};
	const progress=running?t("Research and review","Investigación y revisión")+" · "+(plan.position||Math.min(5,plan.posts.filter(p=>p.review||p.blocked).length+1))+" / 5":
		issue==="location"?t("Enter city and country and regenerate the calendar.","Indica ciudad y país y regenera el calendario."):
		issue==="sources"?t("Two matching sources could not be found.","No se encontraron dos fuentes coincidentes."):
		issue==="hold"?t("The editorial check blocked this draft.","El control editorial ha bloqueado este borrador."):
		issue?t("Review paused. Reload and retry.","Revisión pausada. Recarga y vuelve a intentarlo."):"";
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
		{site.reviewEnabled&&<div className="grid gap-2 rounded-xl border p-3">
			<strong>{t("Editorial review","Revisión editorial")} · {reviewed} / {plan.posts.length}</strong>
			<small>{t("The map checks the place and location. A second AI pass edits the article and email. You can return later.","El mapa contrasta el lugar y su ubicación. Un segundo agente revisa el artículo y el correo. Puedes volver más tarde.")}</small>
			{pending&&!approved&&!running&&<Button size="sm" type="button" onClick={()=>researchAll()}>{plan.posts.some(p=>p.blocked)?t("Retry with short guides","Reintentar con guías breves"):t("Research all articles","Investigar y revisar")}</Button>}
			{pending&&!approved&&!running&&!reviewed&&!plan.posts.some(p=>p.blocked)&&<Button size="sm" type="button" variant="outline" onClick={()=>researchAll(true)}>{t("Prepare short guides","Preparar guías breves")}</Button>}
			<small role="status">{progress}</small>
		</div>}
		<div className="divide-y rounded-xl border">
			{plan.posts.map((post,i)=>{
				const copy=hotelConversion(post,site,language,reviews?.find(row=>row.id===selected[i]));
				return <details key={post.date} className="p-3">
				<summary className="cursor-pointer"><time className="text-xs text-muted-foreground">{post.date}</time><div className="font-medium">{post.title}</div></summary>
				{post.blocked&&<div className="grid gap-1">
					<p className="text-sm text-destructive">{reasons[post.blocked]}</p>
					{post.evidence?.map(row=><a key={row.url} className="underline" href={row.url} target="_blank" rel="noreferrer">{row.title} ↗</a>)}
				</div>}
				{post.review?.short&&<small>{t("Short guide · AI selects and revises prepared text","Guía breve · La IA elige y revisa textos preparados")}</small>}
				{post.review&&<details className="mt-2 text-xs"><summary className="cursor-pointer">{t("Compare draft and sources","Comparar borrador y fuentes")}</summary>
					<div className="grid gap-2 py-2">
						{post.review.sources.map(row=><div key={row.url}><a href={row.url} target="_blank" rel="noreferrer" className="underline">{row.title} ↗</a><p>{row.excerpt}</p></div>)}
						<time>{post.review.checkedAt.slice(0,10)}</time>
						<strong>{t("First draft","Primer borrador")}</strong>
						<p>{post.review.draft.intro}</p><p>{post.review.draft.tip}</p><p>{post.review.draft.email}</p>
					</div>
				</details>}
				{post.review&&<strong>{t("Reviewed version","Versión revisada")}</strong>}
				<p className="my-3 whitespace-pre-line">{copy.body}</p>
				{!saved[i]&&<details className="mb-3 text-xs">
					<summary className="cursor-pointer">{t("Rooms, bookings and search","Habitaciones, reservas y buscadores")}</summary>
					<div className="my-3 grid gap-2">
						<strong>Meta title · og:title</strong><p>{copy.title}</p>
						<strong>Meta description · og:description</strong><p>{copy.description}</p>
						{copy.ad&&<div className="rounded border p-2"><strong>{t("Search ad draft","Borrador de anuncio de búsqueda")}</strong><p>{copy.ad.headline}</p><p>{copy.ad.description}</p><a className="underline" href={copy.ad.url} target="_blank" rel="noreferrer">{t("Check booking page","Verificar página de reserva")}</a></div>}
						{!copy.cta&&<a href="/reputation" className="underline">{t("Set your booking link","Configura tu enlace de reserva")}</a>}
						{site.hasReviews&&reviews===null&&<Button type="button" size="sm" variant="outline" onClick={()=>run(async()=>setReviews(await hotelReviewOptions(site.id,language)))}>{t("Check Google reviews","Consultar reseñas de Google")}</Button>}
						{!site.hasReviews&&<a href="/reputation" className="underline">{t("Connect Google Maps","Conectar Google Maps")}</a>}
						{reviews?.length===0&&<p>{t("No verified review available.","No hay una reseña verificada disponible.")}</p>}
						{reviews?.length>0&&<fieldset className="grid gap-3"><legend>{t("Choose a guest quote","Elige una cita de un huésped")}</legend>
							{reviews.map(row=><div key={row.id}><label><input type="checkbox" checked={selected[i]===row.id} onChange={e=>setSelected({...selected,[i]:e.target.checked?row.id:null})}/> {row.text}</label>
							<p>{row.authorUrl?<a className="underline" href={row.authorUrl} target="_blank" rel="noreferrer">{row.author}</a>:row.author} · <a className="underline" href={row.url} target="_blank" rel="noreferrer">Google Maps ↗</a></p></div>)}
						</fieldset>}
					</div>
				</details>}
				<details className="mb-3"><summary className="cursor-pointer">{t("Newsletter","Boletín")}</summary><strong>{post.title}</strong><p className="whitespace-pre-line">{copy.email}</p></details>
				{saved[i]?<a href={saved[i]} target="_blank" rel="noreferrer" className="underline">{t("Review draft","Revisar borrador")}</a>:<Button type="button" disabled={pending&&post.review?.status!=="ready"} variant="outline" size="sm" onClick={()=>run(async()=>{
					const link=await keepBlogPost(site.id,copy.title,copy.body,copy.description);
					if(!link)return fail();
					setSaved({...saved,[i]:link});
				})}>{t("Save article as draft","Guardar artículo como borrador")}</Button>}
			</details>;})}
		</div>
		<small>{site.zone} · {t("Approval records your decision. Nothing is scheduled, published or sent.","La aprobación registra tu decisión. No se programa, publica ni envía nada.")}</small>
		<Button type="button" disabled={approved||pending} onClick={()=>run(async()=>{
			if(await approveCalendar(site.id,plan.id))setApproved(true);else fail();
		})}>{approved?t("Calendar approved","Calendario aprobado"):t("Approve calendar","Aprobar calendario")}</Button>
	</fieldset>;
}
