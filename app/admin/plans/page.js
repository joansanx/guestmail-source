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
	if (!await writeCatalog(entries, revision, String(admin._id))) redirect("/admin/plans?result=conflict");
	revalidatePath("/", "layout");
	redirect("/admin/plans?result=saved");
}

export default async function PlansPage({ searchParams }) {
	await requireAdmin();
	const { rows, revision } = await readCatalog();
	const { result } = await searchParams;
	return <form autoComplete="off" action={save} key={revision} className="mx-auto max-w-4xl space-y-5">
		<input type="hidden" name="revision" value={revision} />
		<h1 className="text-3xl font-semibold">Plan availability</h1>
		<p>Choose the plans and billing periods for new purchases. Existing subscriptions keep their terms. Set the total in USD for each recurring payment.</p>
		<p className="rounded-xl bg-muted p-4 text-sm">{areSalesPaused() ? "Sales are paused. Saving does not enable payments." : "Checkout requires a matching Stripe price."}</p>
		{result && <p role="status">{result === "saved" ? "Catalog saved" : result === "conflict" ? "Another administrator saved first. Review the latest values." : "Select a frequency per active plan and enter whole USD amounts from 1 to 99999."}</p>}
		<div className="divide-y rounded-2xl border">{rows.map((plan) =>
			<fieldset key={plan.id} className="grid gap-3 p-4 sm:grid-cols-[1.4fr_3fr]">
				<label className="flex items-center gap-3 font-semibold"><input type="checkbox" className="size-5 accent-current" name={"active-" + plan.id} defaultChecked={plan.active}/>{plan.name}</label>
				<details open={plan.id==="starter"}><summary className="cursor-pointer text-sm"><span>Billing frequency</span> <span className="text-muted-foreground">{plan.periods.map(term=>getIntervalTerms(term).months).join(" / ")} mo</span></summary>
				<div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{SALE_PERIODS.map((term) =>
					<div key={term} className="flex cursor-pointer flex-col gap-1 rounded-xl border p-2 text-sm has-checked:bg-muted">
						<label className="flex items-center gap-1"><input aria-label={plan.name + " " + getIntervalTerms(term).months} className="accent-current" name={plan.id} type="checkbox" value={term} defaultChecked={plan.periods.includes(term)}/>{getIntervalTerms(term).months} mo</label>
						<input type="number" aria-label={plan.name + " USD / " + getIntervalTerms(term).months} className="min-w-0 w-full rounded-md border bg-background p-1.5 tabular-nums" name={plan.id + "-" + term} min="1" max="99999" required defaultValue={getPrice(plan,term)}/>
					</div>)}</div></details>
			</fieldset>)}</div>
		<div className="sticky bottom-0 flex items-center justify-between border-t bg-background py-4"><a className="underline" target="_blank" rel="noopener" href="/pricing">Preview pricing</a><Button>Save catalog</Button></div>
	</form>;
}
