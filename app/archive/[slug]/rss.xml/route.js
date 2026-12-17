import {getArchiveNewsletter,listArchiveIssues} from "@/lib/archive-data";
import {blogResponse,publicPosts,hotelRss} from "@/lib/hotel-blog";
export async function GET(request,{params}){
	const newsletter=await getArchiveNewsletter((await params).slug);
	if(!newsletter) return blogResponse(null);
	const data=publicPosts(newsletter,await listArchiveIssues(newsletter));
	return blogResponse(hotelRss(newsletter,data),"application/rss+xml");
}
