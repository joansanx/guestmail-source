import {getArchiveUrls} from "./archive-hosts.js";
import {getIssueSeo} from "./archive-seo.js";
import {renderIssueBody} from "./archive-content.js";
import {htmlToText} from "./render-email.js";

const line=value=>String(value??"").replace(/\s+/g," ").trim().replace(/[<>]/g,"");
export function hotelIndex(newsletter,posts){
	const urls=getArchiveUrls(newsletter);
	return ["# "+line(newsletter.name),"","> "+urls.siteIndex,"",...["ai-instructions","api/posts.json","rss.xml","llms-full.txt"].map(path=>"- ["+path+"]("+urls.siteIndex.replace(/\/$/,"")+"/"+path+")"),"","## Blog","",
		...posts.filter(issue=>issue.archiveListed!==false).map(issue=>"- ["+line(issue.subject).replaceAll("[","").replaceAll("]","")+"]("+urls.absolutePost(issue.archiveSlug)+".md)"),""].join("\n");
}
export function hotelMarkdown(newsletter,issue){
	if(!issue || issue.archiveListed===false) return null;
	const {jsonLd:post}=getIssueSeo(newsletter,issue);
	const html=renderIssueBody(issue).html.replace(/<h([1-6])\b[^>]*>/gi,(_,level)=>"\n\n"+"#".repeat(Math.max(2,Number(level)))+" ");
	const text=htmlToText(html).replaceAll("<","&lt;").replaceAll(">","&gt;");
	const urls=getArchiveUrls(newsletter);
	return ["# "+line(post.headline),post.description && "> "+line(post.description),
		[line(post.author.name),line(newsletter.name),post.datePublished?.slice(0,10),post.dateModified!==post.datePublished && post.dateModified?.slice(0,10)].filter(Boolean).join(" · "),
		text,"---",post.url,urls.siteIndex+(urls.host?"":"/")+"llms.txt"].filter(Boolean).join("\n\n")+"\n";
}
export function blogResponse(body,type,url){
	if(!body)return new Response("Not found",{status:404});
	return new Response(body,{headers:{"Content-Type":type+"; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(url && {Link:"<"+url+">; rel=canonical"})}});
}

export function postGraph(newsletter,issue,body){
	const {jsonLd:post}=getIssueSeo(newsletter,issue);
	const url=post.url;
	const graph=[post,{"@type":"ImageObject","@id":url+"#image",contentUrl:post.image[0]},
		{"@type":"BreadcrumbList","@id":url+"#breadcrumbs",itemListElement:[newsletter.name,issue.subject].map((name,i)=>({"@type":"ListItem",position:i+1,name,item:i?url:post.isPartOf.url}))}];
	post.author={...post.author,"@id":post.author.url?post.author.url+"#author":url+"#author"};
	post.image=[{"@id":url+"#image"}];
	const faq=[];
	if(body.kind==="article") for(const m of body.html.matchAll(/<h[23]\b[^>]*>((?:(?!<\/h[23]>)[^])*)<\/h[23]>\s*<p\b[^>]*>([^]*?)<\/p>/gi)){
		const name=htmlToText(m[1]),text=htmlToText(m[2]);
		if(name.endsWith("?") && name.toLowerCase().includes(newsletter.name.toLowerCase()) && text && !faq.some(q=>q.name===name))
			faq.push({"@type":"Question",name,acceptedAnswer:{"@type":"Answer",text}});
	}
	if(faq.length) graph.push({"@type":"FAQPage","@id":url+"#faq",isPartOf:{"@id":post["@id"]},mainEntity:faq});
	return {"@context":"https://schema.org","@graph":graph};
}

const xml=value=>String(value??"").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export function publicPosts(newsletter,issues){
	const urls=getArchiveUrls(newsletter);
	const posts=issues.filter(issue=>issue.archiveListed!==false).map(issue=>{
		const url=urls.absolutePost(issue.archiveSlug);
		const date=issue.sentAt??issue.startedAt;
		return {url,title:issue.subject,description:issue.previewText||"",date,updated:issue.editedAt??date,markdown:url+".md"};
	});
	return {site:urls.siteIndex,language:newsletter.agent?.language==="es"?"es":"en",count:posts.length,posts};
}
export function hotelRss(newsletter,data){
	const title=xml(newsletter.name);
	return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+title+'</title><link>'+xml(data.site)+'</link><language>'+data.language+'</language><description>'+xml(newsletter.description||newsletter.name)+'</description>'+
	data.posts.map(p=>'<item><title>'+xml(p.title)+'</title><link>'+xml(p.url)+'</link><guid>'+xml(p.url)+'</guid><description>'+xml(p.description)+'</description>'+(p.date?'<pubDate>'+new Date(p.date).toUTCString()+'</pubDate>':'')+'</item>').join("")+'</channel></rss>';
}
