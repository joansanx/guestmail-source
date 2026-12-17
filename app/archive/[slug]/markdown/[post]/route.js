import {getArchiveNewsletter,getArchiveIssue} from "@/lib/archive-data";
import {getArchiveUrls} from "@/lib/archive-hosts";
import {blogResponse,hotelMarkdown} from "@/lib/hotel-blog";
export async function GET(request,{params}){
	const {slug,post}=await params;
	const newsletter=await getArchiveNewsletter(slug);
	if(!newsletter) return blogResponse(null);
	const issue=await getArchiveIssue(newsletter,post);
	return blogResponse(hotelMarkdown(newsletter,issue),"text/markdown",getArchiveUrls(newsletter).absolutePost(post));
}
