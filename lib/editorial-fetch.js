import {reviewEnabled} from "./hotel-setup.js";

export function editorialFetch(review,url,options,env=process.env,send=fetch){
	if(review||!reviewEnabled(env)||env.EDITOR_WRITER!=="deepseek")return send(url,options);
	if(!env.EDITOR_TOKEN)throw Error("disabled");
	const {messages,format}=JSON.parse(options.body);
	return send("http://127.0.0.1:3178/write",{...options,redirect:"error",cache:"no-store",headers:{"Content-Type":"application/json",Authorization:"Bearer "+env.EDITOR_TOKEN},body:JSON.stringify({messages,format})});
}
