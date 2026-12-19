import {excerptReview} from "./reputation-rules.js";

function link(raw) {
	try {
		const url=new URL(raw);
		if(url.protocol!=="https:"||url.username||url.password)return "";
		return url.href.replaceAll("(","%28").replaceAll(")","%29");
	}catch{return "";}
}
const plain=s=>String(s||"").replace(/\s+/gu," ").trim();
const escape=s=>plain(s).replace(/[\\`*_[\]<>#|~]/g,"\\$&");
function trim(s,n){
	return s.length<=n?s:s.slice(0,n-1).replace(/\s+\S*$/u,"")+"…";
}
export function reviewQuote(review) {
	if(!review?.recommended||review.rating<4||!review.author||!review.text||!link(review.url))return "";
	const author=link(review.authorUrl)?"["+escape(review.author)+"]("+link(review.authorUrl)+")":escape(review.author);
	return "> “"+escape(excerptReview(review.text,240))+"”\n>\n> "+author+" · [Google Maps]("+link(review.url)+")";
}
export function hotelConversion(post,site,lang,review){
	const es=lang==="es";
	const dining=site.kind==="restaurant";
	const name=link(site.bookingUrl)?plain(site.name):"";
	const url=link(site.bookingUrl);
	const subject=plain(post.title).replace(/\s*\(([^()]+)\) · \1$/u," · $1");
	const title=trim(name&&subject.length+name.length<=62&&!subject.includes(name)?subject+" | "+name:subject,65);
	const intro=plain(post.article.split("\n\n")[0]);
	const topic=subject.split(" · ")[0];
	const description=trim((intro.includes(topic)?intro:topic+" · "+intro)+" "+name,155);
	const label=dining?(es?"Consultar mesas":"Check tables"):(es?"Ver habitaciones y fechas":"Check rooms and dates");
	const invitation=dining?(es?"¿Dónde comer después del paseo? Consulta los horarios de ":"Planning a meal after your walk? Check dining times at "):
		(es?"¿Vas a pasar la noche? Compara las habitaciones de ":"Staying overnight? Compare rooms at ");
	const ending=dining?".":(es?" y revisa qué incluye la tarifa para tus fechas.":" and check what the rate includes for your dates.");
	const cta=url?"["+label+"]("+url+")":"";
	const close=name&&url?invitation+escape(name)+ending:"";
	const quote=reviewQuote(review);
	const body=[post.article,quote,close,cta].filter(Boolean).join("\n\n");
	const email=[post.email,quote,close,cta].filter(Boolean).join("\n\n");
	const ad=url?{headline:trim(name,30),description:trim(label+" · "+topic,90),url} : null;
	return {title,description,body,email,cta,quote,ad};
}
