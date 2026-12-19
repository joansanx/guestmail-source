import Link from "next/link";
import {handbook} from "@/lib/marketing/hotel-handbook";
import {toHtml} from "@/lib/marketing/content-render";
export default function HotelHandbook({lang,changes=false}){
	const copy=handbook[lang];
	const path=changes?"/help/changelog":"/help/hotels";
	return <article lang={lang} data-no-translate className="mx-auto max-w-2xl pb-12">
		<nav className="mb-9 flex justify-between text-sm underline underline-offset-4">
			<Link href={(changes?"/help/hotels":"/help/changelog")+(lang==="es"?"?lang=es":"")}>{changes?copy.guide:copy.changes}</Link>
			<Link href={path+(lang==="en"?"?lang=es":"")}>{lang==="es"?"English":"Español"}</Link>
		</nav>
		<h1 className="font-display text-4xl tracking-tight text-balance">{changes?copy.changes:copy.guide}</h1>
		{!changes&&<p className="mt-4 text-lg text-muted-foreground">{copy.intro}</p>}
		<ol className="mt-10 border-l pl-6">{(changes?copy.releases:copy.chapters).map(([title,body],i)=><li className="relative mb-10" key={title}>
			<span className="absolute -left-[1.85rem] top-2 size-3 rounded-full border-2 border-background bg-amber-400"/>
			<h2 className="mb-2 text-xl font-semibold">{!changes&&String(i+1).padStart(2,"0")+" · "}{title}</h2>
			<div className="leading-7 text-muted-foreground [&_a]:text-foreground [&_a]:underline" dangerouslySetInnerHTML={{__html:toHtml(body)}}/>
		</li>)}</ol>
	</article>;
}
