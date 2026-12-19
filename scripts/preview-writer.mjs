import http from "node:http";
import {generate} from "../lib/deepseek-editor.js";
const token=process.env.EDITOR_TOKEN;
if(!token||token.length<32)throw Error("disabled");
let count=0,until=0;
http.createServer(async(req,res)=>{
	if(req.method!=="POST"||req.url!=="/write"||req.headers.host!=="127.0.0.1:3178"||req.headers.authorization!=="Bearer "+token)return res.writeHead(403).end();
	if(Date.now()>until){until=Date.now()+3600000;count=0;}
	if(++count>40)return res.writeHead(429).end();
	try{
		let body="";
		for await(const chunk of req){body+=chunk;if(body.length>14000)return res.writeHead(413).end();}
		const result=await generate(JSON.parse(body),process.env);
		console.info("editor",result.model);
		res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(result));
	}catch(e){
		console.warn("editor",/^provider-\d{3}$/.test(e.message)?e.message:"invalid response");
		res.writeHead(502).end();
	}
}).listen(3178,"127.0.0.1");
