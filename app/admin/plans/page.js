import { syncTestCatalog, testSyncReady } from "@/lib/catalog-stripe";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { readCatalog, writeCatalog } from "@/lib/catalog-store";
import { readCatalogForm } from "@/lib/catalog";
import { SALE_PERIODS, getIntervalTerms, getPrice } from "@/lib/plans";
import { areSalesPaused } from "@/lib/config";
import { Button } from "@/components/ui/button";

async function save(data) {
	"use server";
	const admin = await requireAdmin();
	if (!data.has("revision")) redirect("/admin/plans?result=invalid");
	const entries = readCatalogForm(data);
	const revision = Number(data.get("revision"));
	if (!entries || !Number.isSafeInteger(revision) || revision < 0) redirect("/admin/plans?result=invalid");
	if (!await writeCatalog(entries, revision, String(admin._id ?? admin.id))) redirect("/admin/plans?result=conflict");
	revalidatePath("/", "layout");
	redirect("/admin/plans?result=saved");
}

async function synchronize(data){
	"use server";
	await requireAdmin();
	if(!testSyncReady()) redirect("/admin/plans?result=off");
	const catalog=await readCatalog();
	if(String(catalog.revision)!==data.get("revision")) redirect("/admin/plans?result=conflict");
	let status;
	try{
		const apply=data.get("mode")==="apply";
		const count=await syncTestCatalog(catalog,apply);
		status=(apply?"synced":"checked")+"&count="+count;
	}catch{status="failed";}
	redirect("/admin/plans?result="+status);
}

export default async function PlansPage({ searchParams }) {
	await requireAdmin();
	const { rows, revision } = await readCatalog();
	const { result,count } = await searchParams;
	const messages={off:"Stripe test mode unavailable",failed:"Sync incomplete. Compare again before retrying.",checked:"Prices to create or replace",synced:"Test prices updated",saved:"Catalog saved",conflict:"Another administrator saved first. Review the latest values.",invalid:"Check limits, prices, discounts and active periods."};
	return <><form action={synchronize} className="mx-auto mb-6 max-w-4xl rounded-xl border p-4">
	<input type="hidden" name="revision" value={revision}/>
	<p className="font-semibold">Stripe · Test</p>
	<p className="my-2 text-sm">Only saved, active options are synced. Existing subscriptions and disabled prices are left untouched.</p>
	{testSyncReady()?<div className="flex flex-wrap gap-2"><Button variant="outline" name="mode" value="check">Compare with Stripe</Button>
	{result==="checked" && Number(count)>0 && <Button name="mode" value="apply">Sync test prices</Button>}</div>:<p>Stripe test mode unavailable</p>}
	{Object.hasOwn(messages,result) && <p role="status" className="mt-2 font-medium"><span>{messages[result]}</span> {["checked","synced"].includes(result)?Number(count):""}</p>}
	</form><form autoComplete="off" action={save} key={revision} className="mx-auto max-w-4xl space-y-5">
		<input type="hidden" name="revision" value={revision} />
		<h1 className="text-3xl font-semibold">Plan availability</h1>
		<p>Choose the plans and billing periods for new purchases. Existing subscriptions keep their prices. Set the total in USD for each recurring payment.</p>
		<p className="rounded-xl bg-muted p-4 text-sm">{areSalesPaused() ? "Sales are paused. Saving does not enable payments." : "Checkout requires a matching Stripe price."}</p>
		<p className="text-sm">Limits apply to all accounts on the plan unless overridden. Discounts reduce the entered total, rounded to the nearest dollar with a minimum of $1.</p>
		<div className="divide-y rounded-2xl border">{rows.map((plan) =>
			<fieldset key={plan.id} className="grid min-w-0 gap-3 p-4 sm:grid-cols-[1fr_3fr]">
				<label className="flex items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-current" name={"active-" + plan.id} defaultChecked={plan.active}/>{plan.name}</label>
				<details open={plan.id==="starter"}><summary className="cursor-pointer text-sm"><span>Billing frequency</span> <span className="text-muted-foreground">{plan.periods.map(term=>getIntervalTerms(term).months).join(" / ")} mo</span></summary>
				<div className="my-4 grid gap-2 sm:grid-cols-3">{[["subscribers","Active contacts"],["emailsPerMonth","Emails per month"],["newsletters","Newsletters"]].map(([field,label])=><label key={field} className="min-w-0 text-sm"><span>{label}</span><input type="number" className="w-full rounded-md border p-2" min="1" max="999999999" required name={plan.id+"-"+field} defaultValue={plan[field]}/></label>)}</div>
				<div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{SALE_PERIODS.map((term) =>
					<div key={term} className="flex cursor-pointer flex-col gap-1 rounded-xl border p-2 text-sm has-checked:bg-muted">
						<label className="flex items-center gap-1"><input aria-label={plan.name + " " + getIntervalTerms(term).months} className="accent-current" name={plan.id} type="checkbox" value={term} defaultChecked={plan.periods.includes(term)}/>{getIntervalTerms(term).months} mo</label>
						<input type="number" aria-label={plan.name + " USD / " + getIntervalTerms(term).months} className="min-w-0 w-full rounded-md border bg-background p-1.5 tabular-nums" name={plan.id + "-" + term} min="1" max="99999" required defaultValue={plan.totals[term] ?? getPrice(plan,term)}/>
						<label className="text-xs"><span>Discount %</span><input className="w-full rounded border p-1" type="number" name={plan.id+"-off-"+term} min="0" max="99" required defaultValue={plan.discounts[term]??0}/></label>
						<small><span>Saved</span> · USD {getPrice(plan,term)}</small>
					</div>)}</div></details>
			</fieldset>)}</div>
		<div className="sticky bottom-0 flex items-center justify-between border-t bg-background py-4"><a className="underline" target="_blank" rel="noopener" href="/pricing">Preview pricing</a><Button>Save catalog</Button></div>
	</form></>;
}
