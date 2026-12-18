import {clean} from "./editorial-research.js";

export function hotelDestination(address=""){
	const parts=String(address??"").split(/[,\n]/).map(s=>s.trim()).filter(Boolean);
	const countries={españa:"ES",spain:"ES",francia:"FR",france:"FR","united kingdom":"GB",uk:"GB",portugal:"PT",italy:"IT",italia:"IT",usa:"US","united states":"US",méxico:"MX",mexico:"MX",canada:"CA",ireland:"IE",germany:"DE",australia:"AU"};
	const last=parts.at(-1)??"";
	const known=countries[last.toLowerCase()]??(/^[A-Z]{2}$/.test(last)?last:"");
	let country=known;
	if(!country&&parts.length>1){
		for(const locale of ["en","es"]){
			const names=new Intl.DisplayNames(locale,{type:"region",fallback:"none"});
			for(let i=0;i<676;i++){
				const code=String.fromCharCode(65+Math.floor(i/26),65+i%26);
				if(names.of(code)?.toLowerCase()===last.toLowerCase()){country=code;break;}
			}
			if(country)break;
		}
	}
	if(country)parts.pop();
	if(country==="US"&&/^[A-Z]{2}(?:\s+\d{5}(?:-\d{4})?)?$/.test(parts.at(-1)))parts.pop();
	const city=(parts.slice(1).find(s=>/^\d{4,6}\s+\p{L}/u.test(s))??parts.at(-1)??"").replace(/^\d{4,6}\s+/,"").replace(/\s+\d{4,6}$/,"");
	return {country,city:validCity(city)&&!/\b(st|street|rd|road|lane|drive|plaza|boulevard|avenida|calle|carrer|rue|hotel|avenue|plaza)\b/i.test(city)?city:""};
}
export const validCity=s=>typeof s==="string"&&s.length>=2&&s.length<=60&&/^\p{L}+(?:[ '’-]\p{L}+)*$/u.test(s);
const field=s=>typeof s==="string"?clean(s).replace(/[*#\u0060()\\]/g,"").trim():"";
export function destinationSources(items,city,country,now=Date.now()){
	if(!validCity(city)||!(/^[A-Z]{2}$/.test(country))||!Array.isArray(items)||items.length!==2)return [];
	try{
		const sources=items.map((s,i)=>{
			const u=new URL(s.url);
			const lead=i===1&&s.lead===true;
			const headline=!i||lead;
			const host=u.hostname;
			if(u.protocol!=="https:"||u.port||u.username||u.password||/[()\s<>\\]/.test(s.url)||s.url.length>1600)throw Error();
			if(headline?host!=="news.google.com"||!u.pathname.startsWith("/rss/articles/"):!(/^(www\.)?ticketmaster\.(com|ca|ie|es|co\.uk|com\.au|com\.mx|nl|de)$/.test(host)||(host==="www.madrid.es"&&country==="ES")||(host==="www.paris.fr"&&country==="FR")))throw Error();
			const title=field(s.title),venue=field(s.venue),publisher=field(s.publisher);
			const time=Date.parse(s.date);
			if(new Date(time).toISOString().slice(0,10)!==s.date||title.length<4||title.length>150||(!headline&&!venue)||(headline&&!publisher))throw Error();
			if(headline?(time>now||time<now-12*86400000):(time<=now||time>now+31*86400000))throw Error();
			return {title,venue,publisher,date:s.date,url:u.href,lead,city,country,excerpt:[city,s.date,title,venue||publisher].join(" · ")};
		});
		if(sources[0].url===sources[1].url||sources[0].title===sources[1].title)return [];
		return sources;
	}catch{return [];}
}
export async function researchDestination(city,country,lang){
	if((process.env.GUESTMAIL_PREVIEW!=="true"&&process.env.MAILCHEAP_CLOUD!=="true")||!validCity(city)||!/^[A-Z]{2}$/.test(country))return [];
	try{
		const port=process.env.GUESTMAIL_PREVIEW==="true"?3197:3198;
		const r=await fetch("http://127.0.0.1:"+port+"/?"+new URLSearchParams({city,country,lang}),{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(19000)});
		return r.ok?destinationSources(await r.json(),city,country):[];
	}catch{return [];}
}
