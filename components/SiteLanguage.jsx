"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { chooseLocale } from "@/components/MenuLanguage";

export default function SiteLanguage({ lang = "en" }) {
	const path = usePathname() || "/";
	const reference = /^\/(docs|help)(\/|$)/.test(path);
	useEffect(() => {
		if (reference) return;
		const root = document.documentElement;
		const previous = root.lang;
		root.lang = lang;
		return () => { root.lang = previous; };
	}, [lang, reference]);
	function change() {
		const current = reference ? document.documentElement.lang : lang;
		const next = current === "es" ? "en" : "es";
		const alternate = document.querySelector(`link[rel="alternate"][hreflang="${next}"]`);
		const target = alternate && alternate.origin === location.origin ? alternate.href : next === "es" ? "/es" : "/";
		chooseLocale(next, reference ? undefined : target);
	}
	return <button type="button" className="px-2 py-2 text-xs font-medium hover:underline" translate="no" onClick={change}>{reference ? "EN / ES" : lang === "es" ? "EN" : "ES"}</button>;
}
