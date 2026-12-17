import {getArchiveNewsletter,listedBodies} from "@/lib/archive-data";
import {hotelMarkdown,blogResponse} from "@/lib/hotel-blog";
export async function GET(request,{params}){
	const newsletter=await getArchiveNewsletter((await params).slug);
	if(!newsletter) return blogResponse(null);
	const items=listedBodies(newsletter);
	const encoder=new TextEncoder();
	return blogResponse(new ReadableStream({
		start(controller){controller.enqueue(encoder.encode("# "+newsletter.name+"\n\n"));},
		async pull(controller){
			const {value,done}=await items.next();
			if(done) return controller.close();
			controller.enqueue(encoder.encode(hotelMarkdown(newsletter,value)+"\n"));
		},
		async cancel(){await items.return();}
	}),"text/plain");
}
