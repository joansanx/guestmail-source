import "server-only";
import Stripe from "stripe";
import {getIntervalTerms,getLookupKey,getPrice} from "./plans.js";
import {readCatalog} from "./catalog-store.js";

export function testSyncReady(){
	return process.env.GUESTMAIL_PREVIEW==="true" && process.env.SENDING_ENABLED==="false" && process.env.SALES_PAUSED==="true" && Boolean(process.env.GUESTMAIL_TEST_STRIPE?.startsWith("sk_test_"));
}

export async function syncTestCatalog({rows, revision},apply=false){
	if(!testSyncReady()) throw new Error("Test mode required");
	const stripe=new Stripe(process.env.GUESTMAIL_TEST_STRIPE,{timeout:8000,maxNetworkRetries:1});
	const changes=[];
	for(const row of rows.filter(r=>r.active)){
		const anchor=getLookupKey(row.id,"quarter");
		const keys=[...new Set([anchor,...row.periods.map(t=>getLookupKey(row.id,t))])];
		const prices=[];
		for(let i=0;i<keys.length;i+=10){
			const page=await stripe.prices.list({lookup_keys:keys.slice(i,i+10),limit:100,expand:["data.product"]});
			prices.push(...page.data);
		}
		const product=prices.find(p=>p.lookup_key===anchor)?.product;
		if(!product?.active || product.livemode || product.name!=="GuestMail "+row.name) throw new Error("Check test product");
		for(const term of row.periods){
			const lookup_key=getLookupKey(row.id,term);
			const price=prices.find(p=>p.lookup_key===lookup_key);
			if(price && (price.livemode || price.product.id!==product.id)) throw new Error("Unexpected product");
			const {recurring}=getIntervalTerms(term);
			const unit_amount=getPrice(row,term)*100;
			if(price?.active && price.currency==="usd" && price.unit_amount===unit_amount && price.recurring?.interval===recurring.interval && price.recurring?.interval_count===recurring.interval_count) continue;
			changes.push({product:product.id,currency:"usd",unit_amount,recurring,lookup_key,transfer_lookup_key:true});
		}
	}
	if(apply) for(const change of changes){
		if((await readCatalog()).revision!==revision) throw new Error("Stale catalog");
		await stripe.prices.create(change,{idempotencyKey:"guestmail-test-"+revision+"-"+change.lookup_key+"-"+change.unit_amount});
	}
	return changes.length;
}
