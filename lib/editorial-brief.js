// Keep publisher headlines in their source language and separate publication dates from performance dates.
export function destinationCopy([news,event],lang,{lead,mail,tip}){
	const es=lang==="es", city=news.city;
	const fmt=new Intl.DateTimeFormat(es?"es-ES":"en-GB",{dateStyle:"long",timeZone:"UTC"});
	const date=s=>fmt.format(new Date(s.date));
	const cite=s=>s.publisher+(es?" · Publicado el ":" · Published on ")+date(s)+"\n\n«"+s.title+"»";
	const context={heading:es?"En la prensa de "+city:"In the news in "+city,text:cite(news)};
	const pending=es?"Antes de hacer planes, confirma la fecha, el recinto y el horario con la organización.":"Check the date, venue and start time with the organiser before making plans.";
	if(event.lead){
		const title=es?"Cultura en "+city+" · Dos lecturas locales":"Culture in "+city+" · Two local reads";
		return {title,description:es?"Dos titulares recientes sobre "+city+" y una pista cultural para investigar. Comprueba los detalles con la organización antes de reservar.":"Two recent headlines about "+city+" and a cultural lead to explore. Check the details with the organiser before booking your visit.",
			answer:es?"La fecha que acompaña a cada titular es la de publicación.":"Dates next to headlines indicate when the story was published.",
			sections:[context,{heading:es?"Anuncio pendiente de confirmar":"Event details to confirm",text:cite(event)+"\n\n"+pending}],
			subject:(es?"Una pista cultural en ":"A cultural lead in ")+city,email:(es?"Para tu próxima visita a ":"For your next visit to ")+city+"\n\n"+cite(event)+"\n\n"+pending};
	}
	const when=date(event), venue=event.venue;
	const title=event.title+" · "+city;
	const plan=tip==="route"?(es?"Comprueba la ruta hasta "+venue+" y las opciones de regreso antes de salir.":"Check your route to "+venue+" and your return journey before you leave."):(es?"Consulta el horario y las condiciones de acceso en la ficha del evento antes de reservar.":"Check the start time and entry requirements on the event page before booking.");
	const agenda={heading:es?"En la agenda de "+city:"On the calendar in "+city,text:event.title+"\n\n"+venue+" · "+when+"\n\n"+plan};
	const intro=es?"El "+when+" se presenta «"+event.title+"» en "+venue+", "+city+".":venue+" hosts “"+event.title+"” in "+city+" on "+when+".";
	const descriptions=es?[
		intro, intro+" Consulta el horario antes de ir.",intro+" Revisa el horario y las condiciones de acceso antes de ir.",
		"Qué hacer en "+city+" el "+when+". Consulta el recinto del evento, las recomendaciones para tu visita y una noticia local.",
		"Consulta la agenda cultural del "+when+", el lugar del evento y las recomendaciones de acceso para planificar tu visita."
	]:[
		intro,intro+" Check the schedule before visiting.",intro+" Check start times and entry requirements before your visit.",
		"Explore "+city+" on "+when+" with a local event, practical advice for visiting the venue and a recent headline from the city.",
		"Check the cultural calendar for "+when+", where the event takes place and what to confirm with the organiser before you go."
	];
	const description=descriptions.find(text=>text.length>=120&&text.length<=155)??descriptions.at(-1);
	const invite=mail==="question"?(es?"¿Estarás en "+city+" el "+when+"?":"Will you be in "+city+" on "+when+"?"):(es?"Una fecha para tu visita a "+city:"A date for your trip to "+city);
	return {title:title.length<=65?title:city+" · "+when,description,answer:intro,
		sections:lead==="news"?[context,agenda]:[agenda,context],
		subject:title.length<=90?city+" · "+event.title:city+" · "+when,email:invite+"\n\n"+event.title+" · "+venue+" · "+when+"\n\n"+plan};
}
