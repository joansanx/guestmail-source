export default function PostReview({name,title,description,body,host}){
	const source=String(body??"");
	const plain=source.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
	const named=value=>Boolean(name && value.toLowerCase().includes(name.toLowerCase()));
	const headings=Array.from(source.matchAll(/<h[23]\b[^>]*>(.*?)<\/h[23]>|^#{2,3} (.+)$/gim),m=>(m[1]||m[2]).replace(/<[^>]*>/g,"").trim());
	const questions=headings.filter(h=>h.endsWith("?")&&named(h));
	const checks=[
		[title?.length>0 && title.length<=65,"Keep the title within 65 characters"],
		[description?.length>=120 && description.length<=155,"Summarize the answer in 120 to 155 characters"],
		[named(plain.slice(0,350)),"Name the property in the opening answer"],
		[headings.length>0 && !/<h1\b|^# /im.test(source),"Use section headings and leave the main title separate"],
		[(source.match(/<li\b|^[-*] /gim)||[]).length>=5,"List five useful facts for the guest"],
		[questions.length>=6&&questions.length<=8,"For a guide, include six to eight questions naming the property"],
		[source.includes("/p/")||Boolean(host&&source.includes(host+"/")),"Link to a related page on this site"],
		[/https?:\/\//i.test(source),"Include a link to verify the information"],
		[!/<img\b(?![^>]*\balt=["'][^"']+["'])/i.test(source),"Describe each image"]
	];
	return <details className="my-4 rounded-xl border p-3 text-sm">
		<summary className="cursor-pointer font-medium"><span>Search and AI review</span> · {checks.filter(([ok])=>ok).length}/{checks.length}</summary>
		<ul className="mt-3 space-y-2">{checks.map(([ok,label])=><li key={label} className="flex gap-2"><b aria-hidden="true">{ok?"✓":"○"}</b><span>{label}</span></li>)}</ul>
		<p className="mt-3 text-muted-foreground">Check prices, travel times, dates and booking conditions with the property. Credit the author and sources. Explain your criteria if comparing options.</p>
	</details>;
}
