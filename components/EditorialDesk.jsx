"use client";
import {cityResearch} from "@/lib/editorial-city";
import {publicQuery,research} from "@/lib/editorial-research";
import {useActionState,useEffect,useState} from "react";
import {prepareEdition,recentEdition} from "@/app/(app)/agent/editorial";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {BookOpen,Mail,Sparkles} from "lucide-react";

async function investigate(state,data){
	if(data.get("mode")==="destination"){
		data.set("topic",data.get("place"));
		if(data.get("place")==="Barcelona"&&String(data.get("country")).toUpperCase()==="ES")data.set("mode","city");
	}
	const topic=publicQuery.safeParse(data.get("topic")),place=publicQuery.safeParse(data.get("place"));
	if(!topic.success||!place.success)return {error:"input"};
	const language=data.get("language")==="es"?"es":"en";
	try{
		if(data.get("mode")!=="destination")data.set("research",data.get("mode")==="city"?await cityResearch():JSON.stringify(await research(topic.data,place.data,language)));
	}catch{return {error:"sources"};}
	const result=await prepareEdition(state,data);
	return {topic:topic.data,place:place.data,language,...result};
}

const errors={review:"Review failed. No drafts were created. Try again.",selection:"Reopen the selected newsletter.",input:"Enter a public destination and topic without personal details or links.",limit:"Research limit reached. Try again in an hour.",busy:"Already researching this request. Try again shortly.",sources:"Too few sources. Try a more specific place or landmark.",draft:"Unable to save the article. Check your permissions.",email:"Article saved. Repeat the request to finish the email.",generation:"Research or writing failed. Please try again.",changed:"One draft was removed. Check campaigns before choosing another topic."};

export default function EditorialDesk({id,name,language,location}){
	const [city,setCity]=useState(location.city);
	const [country,setCountry]=useState(location.country);
	const [local,setLocal]=useState(false);
	const [request,action,pending]=useActionState(investigate,null);
	const [saved,setSaved]=useState(null);
	const result=saved?.request===request?saved.value:request;
	useEffect(()=>{
		if(pending||(request&&!request.pending))return;
		let stopped=false,timer;
		async function check(){
			try{
				const value=await recentEdition(id,request?.key);
				if(stopped)return;
				setSaved({request,value});
				if(!value?.pending)return;
			}catch{if(stopped)return;}
			timer=setTimeout(check,5000);
		}
		check();
		return ()=>{stopped=true;clearTimeout(timer);};
	},[id,request,pending]);
	return <section id="editorial" className="mb-8 space-y-4 rounded-2xl border border-violet-300 bg-gradient-to-br from-violet-50 to-background p-5 dark:from-violet-950/30">
		<div className="flex items-center gap-2 text-violet-700 dark:text-violet-300"><Sparkles size={18}/><h2 className="text-xl font-semibold">AI Content Manager</h2></div>
		<p className="text-sm font-medium">{name}</p>
		<label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={local} onChange={e=>setLocal(e.target.checked)}/>Local news and events</label>
		{local?<p className="text-sm">Check the destination suggested from the hotel address. Search uses the city and country only. Event announcements without a verified date and venue are flagged for review.</p>:<p className="text-sm">Research a destination using Wikipedia and Wikivoyage. Prepare a web article and a separate email for review. Your browser sends your destination and topic to Wikipedia and your destination to Wikivoyage. Leave out personal details.</p>}
		<form action={action} className="space-y-3">
			<input name="mode" type="hidden" value={local?"destination":"guide"}/>
			<input name="newsletter" value={id} type="hidden"/>
			<div className="flex flex-wrap gap-3">
				{local?<><label className="min-w-0 flex-1 text-sm"><span>City</span><Input name="place" required maxLength={60} value={city} onChange={e=>setCity(e.target.value)}/></label>
				<label className="text-sm"><span>Country code</span><Input name="country" required pattern="[A-Za-z]{2}" placeholder="ES" maxLength={2} value={country} onChange={e=>setCountry(e.target.value.toUpperCase())}/></label></>:<label className="min-w-0 flex-1 text-sm"><span>Destination</span><Input name="place" required minLength={3} maxLength={100} defaultValue={result?.place??(location.city||"Barcelona")}/></label>}
				<label className="flex flex-col text-sm"><span>Language</span><select name="language" defaultValue={result?.language??language} className="h-9 rounded-lg border bg-background px-2"><option value="en">English</option><option value="es">Español</option></select></label>
			</div>
			{local?<input name="topic" type="hidden" value="Barcelona"/>:<label className="block text-sm"><span>Public topic or landmark</span><Input name="topic" required minLength={3} maxLength={100} defaultValue={result?.topic??"Sagrada Família"}/></label>}
			<Button disabled={pending||result?.pending}>{pending?"Researching and writing…":"Prepare both drafts"}</Button>
			<p className="text-xs text-muted-foreground">{local?"Nothing is published or sent. Return today to reopen this edition.":"Nothing is published or sent. Repeating the same topic opens the original drafts."}</p>
		</form>
		{result?.pending&&<p role="status">{result.topic} · {result.reviewing?<span>Checking facts and correcting both drafts…</span>:<span>Writing both drafts in the background. You can leave this page and return later.</span>}</p>}
		{!pending&&result?.error&&<p role="alert">{errors[result.error]}</p>}
		{!pending && result?.webId && <div className="space-y-4 border-t pt-4">
			<h3 className="font-semibold">Review before approval</h3>
			{result.unconfirmed&&<p className="font-medium text-amber-800">Event details unconfirmed. Verify the date and venue before approval.</p>}
			{result.reviewed&&<p className="text-sm">{result.corrected?"AI review complete. The editor revised the drafts.":"AI review complete. No changes proposed."}</p>}
			<p className="text-sm">{result.website?"Publish the article and check its link before sending the email.":"Website disabled. The email has no article link."}</p>
			{result.checks.similar&&<p>Similar topic found in recent campaigns.</p>}
			{!result.checks.metadata&&<p>Review the title and meta description lengths.</p>}
			{result.checks.domains<2&&<p>Only one source domain. Check another source.</p>}
			{result.checks.unsupported.length>0&&<p><span>Verify these figures against primary sources</span> · {result.checks.unsupported.join(", ")}</p>}
			<p className="text-sm">Check dates, hours, prices and access with the venue. Review each draft in its editor.</p>
			{[["web",BookOpen,"Review article"],["email",Mail,"Review newsletter"]].map(([key,Icon,label])=>result[key+"Id"]&&<article key={key} className="space-y-3 rounded-xl border bg-background p-4">
				<h4 className="flex items-center gap-2 font-semibold"><Icon size={17} className="shrink-0"/>{result[key].subject}</h4>
				<p className="text-sm text-muted-foreground">{result[key].previewText}</p>
				<details><summary className="cursor-pointer text-sm">{result.reviewed?"Reviewed draft":"Original draft"}</summary><p className="mt-2 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">{result[key].content}</p></details>
				<Button asChild><a href={"/campaigns/"+result[key+"Id"]}>{label}</a></Button>
			</article>)}
			<details><summary className="cursor-pointer"><span>Research notes</span> · {new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Madrid"}).format(new Date(result.createdAt))}</summary>
				{result.sources.map(source=><div key={source.url} className="my-3 text-sm [overflow-wrap:anywhere]"><a target="_blank" rel="noopener noreferrer" className="underline" href={source.url}>{source.title} · {new URL(source.url).hostname}</a><p>{source.excerpt}</p></div>)}
			</details>
		</div>}
	</section>;
}
