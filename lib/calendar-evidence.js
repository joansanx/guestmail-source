import {validCity} from "./editorial-destination.js";

const normalize = s=>String(s||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\d]+/gu," ").trim();
const terms = s=>normalize(s).split(" ").filter(t=>t.length>=4&&!/^(casa|plaza|placa|calle|iglesia|sant|santa|parque|museo|museu|museum|church|park|square|palau|palacio|theatre|teatro|teatre|building|hotel)$/.test(t));
async function get(host,params){
	const r=await fetch(host+"?"+new URLSearchParams(params),{headers:{"User-Agent":"GuestMail/1.0 (+https://theguestmail.com)"},redirect:"error",credentials:"omit",signal:AbortSignal.timeout(8500),cache:"no-store"});
	if(!r.ok)throw Error("lookup");
	return r.json();
}
const photon="https://photon.komoot.io/";
export async function localPages(city,country,lang){
	if(!validCity(city)||!(/^[A-Z]{2}$/.test(country))||!["es","en"].includes(lang))return [];
	const result=await get(photon+"api/",{q:city,countrycode:country,limit:6});
	const point=result.features.find(f=>f.properties.countrycode===country&&["city","town","village","locality"].includes(f.properties.type)&&normalize(f.properties.name)===normalize(city));
	if(!point)return [];
	const [lon,lat]=point.geometry.coordinates;
	const endpoint="https://"+lang+".wikipedia.org/w/api.php";
	const query={action:"query",format:"json",formatversion:2};
	const geo=await get(endpoint,{...query,list:"geosearch",gscoord:lat+"|"+lon,gsradius:8000,gslimit:120});
	const candidates=geo.query?.geosearch?.filter(p=>/muse|catedral|cathedral|iglesia|mercad|market|palau|palac|theat|teatr|basil|jard|garden|parque|park|plaza|square|casa |church|monument|torre|tower|puente|bridge|gallery|bibliote|library|castle|castillo|abbey|temple/i.test(p.title))||[];
	const pages=[];
	for(let i=0;i<Math.min(60,candidates.length);i+=20){
		const data=await get(endpoint,{...query,pageids:candidates.slice(i,i+20).map(p=>p.pageid).join("|"),prop:"coordinates|extracts|langlinks",lllang:country==="ES"?"ca":"en",lllimit:50,exintro:1,explaintext:1,exchars:700,exlimit:20});
		pages.push(...(data.query?.pages||[]));
	}
	return pages.filter(p=>p.coordinates?.length&&p.extract?.length>90&&p.title.length<85&&Number.isSafeInteger(p.pageid)&&
		!/[<>@{}\[\]\\]|https?:/i.test(p.title+p.extract)&&!/(demolido|desaparecid|derribad|antiguo edificio|fue un|was a |former |demolished|metro de|metro station|railway|desambiguación)/i.test(p.extract.slice(0,200))&&
		normalize(p.extract).includes(normalize(city))&&terms(p.title+" "+(p.langlinks?.[0]?.title||"")).some(t=>!terms(city).includes(t)))
		.map(p=>({title:p.title,alias:p.langlinks?.[0]?.title||"",excerpt:p.extract.replace(/\s+/g," ").slice(0,680),lat:p.coordinates[0].lat,lon:p.coordinates[0].lon,url:"https://"+lang+".wikipedia.org/?curid="+p.pageid}));
}

export function matchMap(page,features,city,country){
	for(const f of features){
		const p=f.properties;
		const type=({N:"node",R:"relation",W:"way"})[p.osm_type];
		if(!type||!Number.isSafeInteger(p.osm_id)||p.countrycode!==country||!p.name||normalize(p.city||p.locality)!==normalize(city))continue;
		if(["railway","highway","public_transport","shop","office","amenity"].includes(p.osm_key)&&!["theatre","place_of_worship","arts_centre","library"].includes(p.osm_value))continue;
		const [lon,lat]=f.geometry.coordinates;
		const distance=Math.hypot((lon-page.lon)*Math.cos(lat*Math.PI/180),lat-page.lat)*111320;
		const keys=terms(page.title+" "+(page.alias||"")).filter(t=>!terms(city).includes(t));
		const exact=[page.title,page.alias].some(v=>normalize(v?.split(" (")[0])===normalize(p.name));
		if(!(distance<180)||(!exact&&(!(distance<90)||!keys.some(k=>terms(p.name).includes(k)))))continue;
		return {title:p.name,url:"https://www.openstreetmap.org/"+type+"/"+p.osm_id,excerpt:[p.name,p.street,p.district,p.city,p.country].filter(Boolean).join(" · ").slice(0,240)};
	}
	return null;
}
export async function verifyPlace(page,city,country){
	const data=await get(photon+"reverse",{lat:page.lat,lon:page.lon,radius:0.22,limit:40});
	return matchMap(page,data.features,city,country);
}
