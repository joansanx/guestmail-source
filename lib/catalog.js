import { PLANS, SALE_PERIODS } from "./plans.js";

export function catalogRows(config) {
	return PLANS.map((plan) => {
		const entry = config?.[plan.id];
		const periods = entry ? SALE_PERIODS.filter((id) => entry.periods.includes(id)) : ["quarter"];
		return { ...plan, newsletters:3, ...entry?.limits, discounts:entry?.discounts ?? {}, totals: entry?.totals ?? {}, active: entry ? entry.active && periods.length > 0 : true, periods };
	});
}

export function readCatalogForm(data) {
	const entries = {};
	for (const { id } of PLANS) {
		const periods = data.getAll(id);
		const active = data.has("active-" + id);
		if ((active && !periods.length) || periods.some((term) => !SALE_PERIODS.includes(term))) return null;
		const totals = {}, discounts = {}, limits = {};
		for(const field of ["subscribers","emailsPerMonth","newsletters"]){
			const raw=data.get(id+"-"+field);
			if(raw===null) continue;
			if(!/^[1-9][0-9]{0,8}$/.test(raw)) return null;
			limits[field]=Number(raw);
		}
		for (const term of SALE_PERIODS) {
			const percent=data.get(id+"-off-"+term) ?? "0";
			if(!/^(0|[1-9][0-9]?)$/.test(percent)) return null;
			discounts[term]=Number(percent);
			const raw = data.get(id + "-" + term);
			if (raw == null || raw === "") continue;
			if (!/^[1-9][0-9]{0,4}$/.test(raw)) return null;
			totals[term] = Number(raw);
		}
		entries[id] = { active, totals, discounts, limits, periods: [...new Set(periods)] };
	}
	return entries;
}
