import {getArchiveNewsletter,listArchiveIssues} from "@/lib/archive-data";
import {blogResponse,hotelIndex} from "@/lib/hotel-blog";
export async function GET(request,{params}){
	const newsletter=await getArchiveNewsletter((await params).slug);
	if(!newsletter) return blogResponse(null);
	return blogResponse(hotelIndex(newsletter,await listArchiveIssues(newsletter)),"text/plain");
}
