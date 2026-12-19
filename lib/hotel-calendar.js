import { normalizeHexColor, getContrast, getLuminance } from "./colors.js";
import { guideFor } from "./hotel-guide.js";
import { shiftDateKey } from "./time-zone.js";

export function hotelTheme(design) {
	const colors = [...new Set(design.palette.map(normalizeHexColor).filter(Boolean))];
	const background = colors.find(c=>getLuminance(c)>.82) || "#ffffff";
	const readable = colors.filter(c=>getContrast(c,background)>=4.5);
	const text = readable.find(c=>getLuminance(c)<.08) || "#191919";
	const accent = readable.find(c=>c!==text && getContrast(c,"#ffffff")>=4.5) || text;
	return { preset: design.serif?"broadsheet":"mailcheap", lightColors:{background,text,accent}, radius:design.rounded?"medium":"none" };
}

export function calendar({source,evidence,selection,lang,name,start,step,city,country,sources}) {
	const es = lang==="es";
	const place = city || name;
	const keys = [...new Set([selection.first,selection.second,...evidence.map(x=>x.key)])];
	const guides = keys.map(key=>evidence.find(x=>x.key===key)).filter(Boolean).map(row=>
		guideFor(source.text,[row],{first:row.key},lang,source.source)?.story).filter(Boolean);
	const extra = es ? [
		["Un primer paseo por "+place, "Guarda la dirección de "+name+" en el mapa antes de salir. Elige un punto al que puedas llegar en quince minutos a pie y vuelve por otra calle. Si encuentras un sitio donde te gustaría cenar, pregunta a qué hora abre la cocina."],
		["Cómo llegar a "+name+" con equipaje", "Comprueba la salida de la estación más cercana a tu ruta. Si llevas maletas, busca un itinerario con ascensores y revisa el último tramo a pie. Guarda también una alternativa por si llegas después del último transporte público."],
		["Una tarde de lluvia en "+place, "Elige un espacio cubierto que te apetezca visitar. Comprueba el día de cierre y la hora del último acceso en su web oficial. Antes de comprar entradas, calcula cuánto tardarás en llegar desde "+name+"."],
		["La última mañana en "+place, "Empieza por la hora a la que necesitas estar en la estación o el aeropuerto. Resta el trayecto y un margen para recoger las maletas. Consulta la hora de salida de tu habitación antes de decidir si cabe una última visita."]
	] : [
		["A first walk around "+place, "Save the address of "+name+" on your map before heading out. Pick a stop within a fifteen-minute walk and return along a different street. If you spot a place for dinner, ask when the kitchen opens."],
		["Getting to "+name+" with luggage", "Check which station exit serves your route. With heavy bags, look for a step-free exit and check the final stretch on foot. Save a second route in case you arrive after the last bus or train."],
		["A rainy afternoon in "+place, "Choose an indoor stop that interests you. Check closing days and last admission on its official website. Before paying for a timed ticket, allow for the journey from "+name+"."],
		["Your last morning in "+place, "Start with the time you need to be at the station or airport. Work backwards, allowing for travel and collecting bags. Check your room departure time before deciding whether you have time for one more visit."]
	];
	const stories = [...guides.slice(0,1),...extra.slice(0,1).map(([title,article])=>({title,article})),...guides.slice(1),...extra.slice(1).map(([title,article])=>({title,article}))];
	const posts = stories.slice(0,5).map(({title,article},i)=>({
		title,article,date:shiftDateKey(start,i*step),
		email:(es?"Hola,\n\n":"Hello,\n\n")+article+"\n\n"+name
	}));
	const button = es?"Recibir la guía":"Get the guide";
	const subscribed = es?"Gracias por suscribirte a la guía de "+name+".":"Thanks for subscribing to the "+name+" guide.";
	const welcome = {subject:es?"Tu guía de "+name:"Your guide to "+name,body:subscribed+"\n\n"+(es?"¿Qué te gustaría saber antes de llegar? Responde a este correo con tu pregunta. Este es el título de tu primera guía.\n"+posts[0].title:"What would you like to know before you arrive? Reply with your question. Here is the topic of your first guide.\n"+posts[0].title)+"\n\n"+name};
	return {city,country,sources,posts,button,subscribed,welcome,theme:hotelTheme(source.design),detected:source.design.palette.length>0};
}
