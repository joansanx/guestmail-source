"use client";

import { chooseLocale } from "@/components/MenuLanguage";
import { LOCALES } from "@/lib/i18n/locale";

export default function LanguageChoice() {
	return (
		<div translate="no" className="flex gap-2 text-sm">
			{LOCALES.map(({ id, label }) => (
				<button type="button" key={id} lang={id} aria-label={label} className="p-1 hover:underline" onClick={() => chooseLocale(id)}>{id.toUpperCase()}</button>
			))}
		</div>
	);
}
