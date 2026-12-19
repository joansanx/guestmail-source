import http from "node:http";
import {localPages,verifyPlace} from "../lib/calendar-evidence.js";
import {validCity} from "../lib/editorial-destination.js";
const cache=new Map();
let busy=false;
// Include the literal bilingual name pair only when it occurs in the source text.
function bilingual(page,map,lang){
	const norm=s=>s.normalize("NFC").toLowerCase().replace(/[\u200b-\u200d]/g,"").replace(/\s+/g," ").trim();
	const local=norm(map.title);
	const translated=page.excerpt.match(/^([^()]{5,110})\s*\((?:en catalán|en castellano|in Catalan|Catalan|Spanish):\s*([^()]{5,110})\)/iu);
	const label=translated&&norm(translated[2])===local?translated[1].trim():page.title.split(" (")[0];
	const excerpt=norm(page.excerpt);
	if(local.length>5&&local!==norm(label)&&excerpt.includes(norm(label))&&excerpt.includes(local)){
		map.excerpt=(lang==="es"?"El extracto identifica el mismo lugar con ambos nombres":"The source names the same landmark in both languages")+" · "+label+" = "+map.title+" · "+map.excerpt;
	}
	return map;
}
async function pairs(city,country,lang){
	const key=JSON.stringify([city,country,lang]);
	if(cache.get(key)?.until>Date.now())return cache.get(key).rows;
	if(busy)throw Error("busy");
	busy=true;
	try{
		const rows=[];
		const pages=await localPages(city,country,lang);
		for(const page of pages.slice(0,20)){
			const map=await verifyPlace(page,city,country);
			if(map&&!rows.some(row=>row.map.url===map.url))rows.push({page,map:bilingual(page,map,lang)});
			if(rows.length===9)break;
			await new Promise(resolve=>setTimeout(resolve,1100));
		}
		// Exact bilingual labels first, then matches based on proximity and shared words.
		const keyName=s=>s.split(" (")[0].trim().normalize("NFC").toLowerCase();
		const score=({page,map})=>keyName(page.title)===keyName(map.title)?2:page.alias&&keyName(page.alias)===keyName(map.title)?1:0;
		rows.sort((a,b)=>score(b)-score(a));
		if(rows.length>=5){
			if(cache.size>=30)cache.delete(cache.keys().next().value);
			cache.set(key,{rows,until:Date.now()+3600000});
		}
		return rows;
	}finally{busy=false;}
}
http.createServer(async(req,res)=>{
	if(req.method!=="GET"||req.headers.host!=="127.0.0.1:3182"||!req.url.startsWith("/places?")||req.url.length>900)return res.writeHead(400).end();
	const params=new URL(req.url,"http://127.0.0.1:3182").searchParams;
	const city=params.get("city"),country=params.get("country"),lang=params.get("lang");
	if(!validCity(city)||!(/^[A-Z]{2}$/.test(country))||!["es","en"].includes(lang))return res.writeHead(400).end();
	try{
		const rows=await pairs(city,country,lang);
		res.writeHead(200,{"content-type":"application/json"}).end(JSON.stringify(rows));
	}catch{res.writeHead(503).end();}
}).listen(3182,"127.0.0.1");
