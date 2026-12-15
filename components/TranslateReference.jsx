"use client";

import { lazy, Suspense, useSyncExternalStore } from "react";
import { LOCALE_COOKIE } from "@/lib/i18n/locale";

const Spanish = lazy(async () => {
	const [{ default: TranslateDom }, { default: entries }] = await Promise.all([import("./TranslateDom"), import("@/lib/i18n/es/reference.json")]);
	return { default: function SpanishReference() { return <TranslateDom extended={entries} />; } };
});
const subscribe = () => () => {};
const spanish = () => document.cookie.split("; ").includes(`${LOCALE_COOKIE}=es`);

// Static reference pages load the extra vocabulary only after an explicit Spanish choice.
export default function TranslateReference() {
	const enabled = useSyncExternalStore(subscribe, spanish, () => false);
	return enabled ? <Suspense fallback={null}><Spanish /></Suspense> : null;
}
