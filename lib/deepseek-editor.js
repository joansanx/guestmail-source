export const routedModel="deepseek/deepseek-v4.1-flash-1017";
export const routedOptions={reasoning:{enabled:false},provider:{data_collection:"deny"}};
export function requestFor(job,env){
	const direct=env.EDITOR_PROVIDER==="deepseek";
	if(!direct&&env.EDITOR_PROVIDER!=="openrouter")throw Error("provider");
	const key=direct?env.DEEPSEEK_API_KEY:env.OPENROUTER_API_KEY;
	if(!key)throw Error("disabled");
	const [system,input]=job.messages;
	if(system.role!=="system"||input.role!=="user"||typeof input.content!=="string"||input.content.length>6000||typeof system.content!=="string"||system.content.length>2400)throw Error("input");
	const raw=JSON.parse(input.content);
	const fields=["lang","city","place","localName","alternateName","localNameInRecord","excerpt","map","language","topic","excerpts","local","context"];
	const data=Object.fromEntries(fields.filter(k=>Object.hasOwn(raw,k)).map(k=>[k,raw[k]]));
	// Never forward private hotel settings, previous drafts, account identifiers or guest lists.
	const content=JSON.stringify(data,(_,v)=>typeof v==="string"?v.replace(/[^\s,;]+@[^\s,;]+/gu,"[email]").replace(/\+?\d(?:[ ().-]*\d){7,}/g,"[phone]"):v);
	const model=direct?"deepseek-v4-flash":routedModel;
	return {
		url:direct?"https://api.deepseek.com/chat/completions":"https://openrouter.ai/api/v1/chat/completions",
		key,body:{model,...(direct?{thinking:{type:"disabled"}}:routedOptions),temperature:0.25,max_tokens:1200,response_format:{type:"json_object"},
			messages:[{role:"system",content:system.content+"\nWrite as a hotel publication. Invite the reader to discover the place independently. Never imply personal attendance, a guided visit, a meeting, a booking or a service by the hotel. No first person.\nReturn only JSON matching this schema. "+JSON.stringify(job.format)},{role:"user",content}]}
	};
}
export async function generate(job,env,send=fetch){
	const {url,key,body}=requestFor(job,env);
	const response=await send(url,{method:"POST",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(70000),
		headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},body:JSON.stringify(body)});
	if(!response.ok)throw Error("provider-"+response.status);
	const result=await response.json();
	const choice=result.choices?.[0];
	if(result.model!==body.model||choice?.finish_reason!=="stop"||!choice.message?.content)throw Error("invalid");
	JSON.parse(choice.message.content);
	return {model:result.model,message:{content:choice.message.content}};
}
