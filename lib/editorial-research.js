import {z} from "zod";
export const publicQuery=z.string().trim().min(3).max(100).regex(/^[\p{L}\p{M}0-9 ,.'’¿?&()-]+$/u).refine(v=>!/\d{6}|https?|www\.|[\p{L}]\.[a-z]{2,}/iu.test(v));
export const clean=s=>String(s??"").replace(/\s+/g," ").replace(/[<>{}\[\]]/g,"").trim();
async function lookup(project,query,lang){
	const host=lang+"."+project+".org";
	const url=new URL("https://"+host+"/w/api.php");
	url.search=new URLSearchParams({action:"query",generator:"search",origin:"*",gsrsearch:query,gsrlimit:project==="wikivoyage"?"1":"8",...(project==="wikipedia"?{exintro:"1"}:{}),prop:"extracts",explaintext:"1",exchars:"1000",exlimit:project==="wikivoyage"?"1":"8",formatversion:"2",format:"json"});
	const response=await fetch(url,{credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(8500)});
	if(!response.ok)return [];
	const pages=(await response.json()).query?.pages??[];
	const terms=query.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").split(/\s+/).filter(w=>w.length>3);
	const relevant=page=>terms.length===0||terms.some(t=>page.title.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").includes(t));
	return pages.filter(p=>relevant(p) && p.pageid>0 && p.extract?.length>90).sort((a,b)=>a.index-b.index).map(p=>({title:clean(p.title),url:"https://"+host+"/?curid="+Number(p.pageid),excerpt:clean(p.extract).slice(0,830)}));
}
export async function research(topic,place,language){
	const lang=language==="es"?"es":"en";
	const results=await Promise.allSettled([lookup("wikipedia",topic+" "+place,lang),lookup("wikivoyage",place,lang),lookup("wikipedia",topic,lang)]);
	const groups=results.map(r=>r.status==="fulfilled"?r.value:[]);
	const normalize=value=>value.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/[^\p{L}\d]+/gu," ").trim();
	const terms=normalize(topic).split(" ").filter(t=>t.length>=3&&!["the","las","los","del","and","for"].includes(t));
	const transit=/\b(estacion|metro|station|subway|railway|ferrocarril)\b/;
	const candidates=[...groups[2],...groups[0]].filter(page=>{
		const label=normalize(page.title);
		if(!transit.test(normalize(topic))&&transit.test(label+" "+normalize(page.excerpt.slice(0,100))))return false;
		if(/desambiguacion|disambiguation|puede referirse|may refer to/.test(label+" "+normalize(page.excerpt.slice(0,120))))return false;
		if(/\b(carrera|race|marathon|pelicula|film|serie|television)\b/.test(normalize(page.excerpt.slice(0,130)))&&!/\b(carrera|race|marathon|pelicula|film|serie|television)\b/.test(normalize(topic)))return false;
		return terms.length&&terms.every(word=>label.split(" ").includes(word));
	});
	const location=normalize(place);
	const local=candidates.filter(p=>normalize(p.title+" "+p.excerpt).includes(location));
	const primary=local.find(p=>normalize(p.title)===normalize(topic))??local[0];
	if(!primary)return [];
	const context=groups[1][0]??candidates.find(p=>p.url!==primary.url);
	return context?[primary,context]:[primary];
}


const source=z.object({
	title:z.string().min(1).max(300).transform(s=>clean(s).replace(/[()*\u0060]/g,"")),
	url:z.string().regex(/^https:\/\/(?:en|es)\.(?:wikipedia|wikivoyage)\.org\/\?curid=[1-9]\d{0,12}$/),
	excerpt:z.string().min(90).max(850).transform(clean)
});
export function readResearch(raw,lang){
	if(typeof raw!=="string"||raw.length>14000)return [];
	try{
		const parsed=z.array(source).min(2).max(3).parse(JSON.parse(raw));
		return [...new Map(parsed.filter(s=>s.url.startsWith("https://"+lang+".")&&s.excerpt.length>=90).map(s=>[s.url,s])).values()];
	}catch{return [];}
}
