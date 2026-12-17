import { isCloud } from "./config.js";

// Prices in USD. Yearly costs 10 months. Stripe prices are found by lookup key
// (mailcheap_<plan>_<monthly|quarterly|yearly>), and checkout refuses a price whose amount differs from this file. A plan
// is only offered once Stripe has its prices on sale (findPlansOnSale in lib/stripe.js).
export const YEARLY_MONTHS = 10;

// months: how long a payment lasts. pricedMonths: how many monthly prices it costs. adverb: its name in a lookup key and
// on the admin pages. recurring: how Stripe says it, which has no quarter.
const INTERVAL_TERMS = [
	{ id: "month", months: 1, pricedMonths: 1, adverb: "monthly", recurring: { interval: "month", interval_count: 1 } },
	{ id: "quarter", months: 3, pricedMonths: 3, adverb: "quarterly", recurring: { interval: "month", interval_count: 3 } },
	{ id: "half", months: 6, pricedMonths: 6, adverb: "semiannual", recurring: { interval: "month", interval_count: 6 } },
	{ id: "year", months: 12, pricedMonths: YEARLY_MONTHS, adverb: "yearly", recurring: { interval: "year", interval_count: 1 } },
];
for (const months of [2,4,5,7,8,9,10,11]) {
	INTERVAL_TERMS.push({ id: "m"+months, months, pricedMonths: months, adverb: "every"+months+"months", recurring: {interval:"month", interval_count:months} });
}
INTERVAL_TERMS.sort((a,b)=>a.months-b.months);
export const INTERVALS = INTERVAL_TERMS.map(({ id }) => id);
export const SALE_PERIODS = [...INTERVALS];
// Default for deployments without an administrator override.
export const INTERVALS_ON_SALE = ["quarter"];

// signupScale: how many times Starter's signup limits the plan gets (getSignupScale).
export const PLANS = [
	{ id: "starter", name: "Starter", monthlyPrice: 19, emailsPerMonth: 20_000, subscribers: 10_000, signupScale: 1 },
	{ id: "growth", name: "Growth", monthlyPrice: 39, emailsPerMonth: 75_000, subscribers: 40_000, signupScale: 2 },
	{ id: "pro", name: "Pro", monthlyPrice: 79, emailsPerMonth: 200_000, subscribers: 100_000, signupScale: 5 },
	{ id: "scale", name: "Scale", monthlyPrice: 149, emailsPerMonth: 500_000, subscribers: 250_000, signupScale: 10 },
	{ id: "max", name: "Max", monthlyPrice: 349, emailsPerMonth: 2_000_000, subscribers: 1_000_000, signupScale: 25 },
	{ id: "ultra", name: "Ultra", monthlyPrice: 799, emailsPerMonth: 5_000_000, subscribers: 2_500_000, signupScale: 50 },
];

export const PLAN_IDS = PLANS.map(({ id }) => id);

const LOOKUP_KEY_PATTERN = new RegExp(`^mailcheap_([a-z]+)_(${INTERVAL_TERMS.map(({ adverb }) => adverb).join("|")})$`);

export function getPlan(id) {
	return PLANS.find((plan) => plan.id === id) ?? null;
}

// An interval without terms of its own, like an account's before its first plan, has the month's.
export function getIntervalTerms(interval) {
	return INTERVAL_TERMS.find(({ id }) => id === interval) ?? INTERVAL_TERMS[0];
}

// The interval of a plan being bought: one on sale.
export function readInterval(value) {
	return INTERVALS_ON_SALE.includes(value) ? value : INTERVALS_ON_SALE[0];
}

export function getPrice(plan, interval) {
	const base = plan.totals?.[interval] ?? plan.monthlyPrice * getIntervalTerms(interval).pricedMonths;
	return Math.max(1,Math.round(base*(100-(plan.discounts?.[interval] ?? 0))/100));
}

// What a month costs per 1,000 emails of the plan's allowance; longer plans spread their price over their months.
export function getPricePerThousand(plan, interval) {
	const monthlyCost = getPrice(plan, interval) / getIntervalTerms(interval).months;
	return monthlyCost / (plan.emailsPerMonth / 1000);
}

export function getLookupKey(planId, interval) {
	return `mailcheap_${planId}_${getIntervalTerms(interval).adverb}`;
}

export function parseLookupKey(lookupKey) {
	const match = LOOKUP_KEY_PATTERN.exec(String(lookupKey ?? ""));
	if (!match || !getPlan(match[1])) return null;
	return { plan: match[1], interval: INTERVAL_TERMS.find(({ adverb }) => adverb === match[2]).id };
}

// Plan buttons on the public pages link here; signed-out visitors come back to it after signing in.
export const CHECKOUT_PATH = "/billing/checkout";

export function getCheckoutPath(planId, interval) {
	return `${CHECKOUT_PATH}?plan=${planId}&interval=${readInterval(interval)}`;
}

// Stripe keeps a subscription past_due while it retries the card; the account keeps working meanwhile.
export const PAID_SUBSCRIPTION_STATUSES = ["active", "trialing", "past_due"];
const PAID_STATUSES = new Set(PAID_SUBSCRIPTION_STATUSES);

export function isPaidStatus(status) {
	return PAID_STATUSES.has(status);
}

// A free plan an admin gave (account.comp) runs from grantedAt until `until`, or for good without one.
export function hasActiveFreePlan(account, now = new Date()) {
	const comp = account?.comp;
	return Boolean(getPlan(comp?.plan) && comp.grantedAt) && (!comp.until || new Date(comp.until) > now);
}

// A plan Stripe bills is in charge while it lasts; a free plan still running takes over when it ends.
export function isOnFreePlan(account, now = new Date()) {
	return !isPaidStatus(account?.subscriptionStatus) && hasActiveFreePlan(account, now);
}

// The free plan while the account is on it, else the plan it pays for, or paid for last.
export function getAccountPlan(account) {
	const plan=getPlan(isOnFreePlan(account) ? account.comp.plan : account?.plan);
	return plan && account?.catalogLimits?.[plan.id] ? {...plan,...account.catalogLimits[plan.id]} : plan;
}

// The limits on signups that send email (lib/actions/contacts.js, lib/sending.js, the forms) keep a leaked key or a script
// from flooding strangers. Starter's are the base, and a bigger plan multiplies them, so a bigger list's viral moment still
// gets through. A self-hosted server has no plans: its accounts get the largest plan's.
export function getSignupScale(account) {
	if (!isCloud()) return PLANS.at(-1).signupScale;
	return getAccountPlan(account)?.signupScale ?? 1;
}

// A rate limit (lib/rate-limit.js) as the account's plan has it.
export function scaleSignupLimit(limit, account) {
	return { ...limit, limit: limit.limit * getSignupScale(account) };
}

// An admin's numbers win over the plan's. A self-hosted server has no plans, so nothing is limited: null.
export function getAccountLimits(account) {
	if (!isCloud()) return null;
	const plan = getAccountPlan(account);
	return {
		emails: account?.limitOverrides?.emailsPerMonth ?? plan?.emailsPerMonth ?? 0,
		subscribers: account?.limitOverrides?.subscribers ?? plan?.subscribers ?? 0,
	};
}
