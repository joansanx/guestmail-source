"use server";
import {researchDestination,validCity} from "@/lib/editorial-destination";
import {cityCopy} from "@/lib/editorial-city-copy";
import {readCity,madridDay} from "@/lib/editorial-city";
import {createHash} from "node:crypto";
import mongoose from "mongoose";
import {requireRole} from "@/lib/selected-newsletter";
import {scoped} from "@/lib/account-scope";
import {runAction} from "@/lib/actions/run-action";
import {after} from "next/server";
import {getArchiveUrls} from "@/lib/archive-hosts";
import {slugify} from "@/lib/slug";
import {isRateLimited} from "@/lib/rate-limit";
import {publicQuery,readResearch} from "@/lib/editorial-research";
import {editorialReady,compose,packageCopy} from "@/lib/editorial";
import Campaign from "@/models/Campaign";

export async function prepareEdition(_state,data){
	const {account,user,selected}=await requireRole("admin");
	if(!editorialReady()||!selected||String(selected._id)!==data.get("newsletter"))return {error:"selection"};
	const language=data.get("language")==="es"?"es":"en";
	const topic=publicQuery.safeParse(data.get("topic")),place=publicQuery.safeParse(data.get("place"));
	if(!topic.success||!place.success)return {error:"input"};
	const scope=scoped(account,{newsletterId:selected._id});
	const reviewEnabled=editorialReady();
	const globalMode=data.get("mode")==="destination";
	const country=String(data.get("country")??"").toUpperCase();
	if(globalMode&&((process.env.GUESTMAIL_PREVIEW!=="true"&&process.env.MAILCHEAP_CLOUD!=="true")||!validCity(place.data)||!/^[A-Z]{2}$/.test(country)))return {error:"input"};
	const local=globalMode||data.get("mode")==="city";
	if(local&&!globalMode&&(!reviewEnabled||place.data!=="Barcelona"))return {error:"selection"};
	const key=createHash("sha256").update(JSON.stringify([globalMode?"destination-v1-"+country+"-"+madridDay():reviewEnabled?(local?"city-v2-"+madridDay():"review-v1"):"relevance-v2",String(account._id),String(selected._id),language,slugify(topic.data,100),slugify(place.data,100)])).digest("hex");
	const editions=mongoose.connection.collection("editorialEditions");
	const filter={...scope,_id:key};
	const ready=await editions.findOne(filter);
	if(ready?.result?.emailId){
		const count=await Campaign.countDocuments({...scope,_id:{$in:[ready.result.webId,ready.result.emailId]}});
		if(count===2)return recentEdition(String(selected._id),key);
		return {error:"changed"};
	}
	if(await isRateLimited({name:"editorial-research",key:String(account._id),limit:8,window:"1 h"}))return {error:"limit"};
	if(ready?.lock>new Date())return {pending:true,key};
	const sources=globalMode?await researchDestination(place.data,country,language):local?readCity(data.get("research")):readResearch(data.get("research"),language);
	if(!ready?.result&&sources.length<2)return {error:"sources"};
	const lock=new Date(Date.now()+(reviewEnabled?960000:540000));
	try{
		await editions.updateOne({...filter,$or:[{lock:{$exists:false}},{lock:{$lt:new Date()}}],"result.emailId":{$exists:false}},{$set:{lock,reviewing:false,requestedAt:new Date(),language,topic:topic.data,place:place.data},$unset:{error:1}},{upsert:true});
	}catch(e){if(e.code===11000)return {error:"busy"};throw e;}
	const locked={...filter,lock};
	after(async()=>{
		const outcome=await generate();
		await editions.updateOne(locked,{$unset:{lock:1},$set:{error:outcome.error??null}});
	});
	return {pending:true,key};

	async function generate(){
	const runDashboardAction=async(name,input)=>{
		try{return {output:await runAction(name,{account,user,via:"dashboard",input})};}
		catch{return {failure:true};}
	};
	let result=ready?.result;
	try{
		if(!result){
			const previous=await Campaign.find(scope).sort({createdAt:-1}).limit(80).select("subject").lean();
			const brief={local,topic:topic.data,place:place.data,language,hotel:selected.name,excerpts:sources.map(s=>s.excerpt.slice(0,510))};
			const draft=local?await cityCopy(sources,language):await compose(brief);
			let raw=draft;
			if(reviewEnabled){
				if(!(await editions.updateOne(locked,{$set:{reviewing:true}})).matchedCount)return {error:"busy"};
				try{raw=local?await cityCopy(sources,language,draft):await compose({...brief,draft},true);}
				catch{return {error:"review"};}
				if(local&&!globalMode&&readCity(data.get("research")).length!==2)return {error:"sources"};
			}
			const copy=packageCopy(raw,sources,language,previous.map(p=>p.subject??""));
			const newsletter=String(selected._id);
			const web=await runDashboardAction("create_campaign",{...copy.web,newsletter,format:"markdown",publishTo:"web",archiveSlug:slugify(copy.web.subject,90)||"guide"});
			if(web.failure)return {error:"draft"};
			const url=getArchiveUrls(selected).absolutePost(web.output.archiveSlug);
			const link=language==="es"?"Leer la guía":"Read the guide";
			const content=copy.email.content+(selected.archiveEnabled?"\n\n["+link+"]("+url+")":"");
			result={...copy,unconfirmed:Boolean(sources[1]?.lead),reviewed:reviewEnabled,corrected:reviewEnabled&&JSON.stringify(raw)!==JSON.stringify(draft),email:{...copy.email,content},webId:web.output.id,sources,language,topic:topic.data,place:place.data,website:Boolean(selected.archiveEnabled),createdAt:new Date().toISOString()};
			await editions.updateOne(locked,{$set:{result}});
		}
		const email=await runDashboardAction("create_campaign",{...result.email,newsletter:String(selected._id),format:"markdown",publishTo:"email"});
		if(email.failure)return {...result,error:"email"};
		result={...result,emailId:email.output.id};
		await editions.updateOne(locked,{$set:{result}});
		return result;
	}catch{return result?{...result,error:"email"}:{error:"generation"};}
	}
}

export async function recentEdition(id,key){
	const {account,selected}=await requireRole("admin");
	if(!editorialReady()||!selected||String(selected._id)!==id)return {error:"selection"};
	const filter=scoped(account,{newsletterId:selected._id,requestedAt:{$exists:true}});
	if(key){
		if(typeof key!=="string"||!/^[a-f0-9]{64}$/.test(key))return {error:"input"};
		filter._id=key;
	}
	const row=await mongoose.connection.collection("editorialEditions").findOne(filter,{sort:{requestedAt:-1}});
	if(!row)return key?{error:"selection"}:null;
	const info={topic:row.topic,place:row.place,language:row.language,key:row._id};
	if(row.result?.sources?.some(s=>s.url.startsWith("https://www.barcelona.cat/")&&!s.date))return null;
	if(row.lock>new Date())return {...info,pending:true,reviewing:row.reviewing};
	if(row.error||!row.result?.emailId)return {...info,error:row.error||"generation"};
	const count=await Campaign.countDocuments({...scoped(account,{newsletterId:selected._id}),_id:{$in:[row.result.webId,row.result.emailId]},status:"draft"});
	return count===2?{...info,...row.result}:{...info,error:"changed"};
}
