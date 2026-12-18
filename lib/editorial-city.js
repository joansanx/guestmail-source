import {clean} from "./editorial-research.js";

const city="https://www.barcelona.cat/infobarcelona/es/";
const agenda="https://analisi.transparenciacatalunya.cat/resource/rhpv-yr4f.json";
const day=86400000;
export const madridDay=(now=Date.now())=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Madrid"}).format(now);
const opts=()=>({credentials:"omit",referrerPolicy:"no-referrer",signal:AbortSignal.timeout(15000),redirect:"error"});

export function readCity(raw,now=Date.now()){
	if(typeof raw!=="string"||raw.length>6000)return [];
	try{
		const [news,event]=JSON.parse(raw);
		const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&new Date(d).toISOString().slice(0,10)===d;
		if(!valid(news.date)||news.date<madridDay(now-14*day)||news.date>madridDay(now))return [];
		if(!valid(event.date)||event.date<=madridDay(now)||event.date>madridDay(now+30*day))return [];
		if(!/^https:\/\/www\.barcelona\.cat\/infobarcelona\/es\/[\w-]+_\d+\.html$/.test(news.url)||!/^\d{6,18}$/.test(event.code))return [];
		return [news,event].map((s,i)=>{
			const title=clean(s.title).replace(/[()*\u0060]/g,"").slice(0,130);
			if(title.length<4||typeof s.text!=="string"||s.text.length<10)throw Error();
			const venue=i?clean(s.text.split(" · ")[0]).replace(/[*#`]/g,"").slice(0,100):"";
			if(i&&venue.length<2)throw Error();
			return {title,venue,date:s.date,url:i?agenda+"?codi="+event.code:news.url,excerpt:[i?"Barcelona event":"Barcelona news published",s.date,title,clean(s.text).slice(0,285)].join(" · ")};
		});
	}catch{return [];}
}

export async function cityResearch(){
	const url=new URL(agenda);
	url.searchParams.set("$where","municipi like '%/barcelona' AND data_inici >= '"+madridDay(Date.now()+day)+"' AND data_inici <= '"+madridDay(Date.now()+30*day)+"'");
	url.searchParams.set("$order","data_inici ASC,codi ASC");
	url.searchParams.set("$limit","50");
	const [html,rows]=await Promise.all([fetch(city,opts()).then(r=>r.text()),fetch(url,opts()).then(r=>r.json())]);
	const doc=new DOMParser().parseFromString(html,"text/html");
	const news=[...doc.querySelectorAll("h3 a[href]")].map(a=>{
		const box=a.closest("h3").parentElement;
		const date=box.querySelector(".date-new")?.textContent.trim().slice(0,10).split("/").reverse().join("-");
		return {title:a.textContent,url:new URL(a.getAttribute("href"),city).href,date,text:box.querySelector("p:not(.date-new)")?.textContent??""};
	}).filter(n=>/arquitectura|cultur|muse|movilidad|transporte|festival|música|parque|navidad|exposici|turismo/i.test(n.title+" "+n.text)).sort((a,b)=>String(b.date).localeCompare(a.date));
	for(const n of news.filter(n=>n.date&&n.url.startsWith(city)).slice(0,4)){
		if(!n.text){
			const article=await fetch(n.url,opts()).then(r=>r.text());
			n.text=new DOMParser().parseFromString(article,"text/html").querySelector('meta[name="description"]')?.content??"";
		}
		for(const e of rows){
		if(!e.espai||!e.descripcio)continue;
		const raw=JSON.stringify([n,{date:e.data_inici.slice(0,10),title:e.denominaci,code:e.codi,text:e.espai+" · "+e.descripcio.slice(0,230)}]);
		if(readCity(raw).length===2)return raw;
		}
	}
	return "[]";
}
