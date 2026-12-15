"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";
import { prepareWorkflow } from "@/app/(app)/automations/assistant";
import spanish from "@/lib/i18n/es/screens";

import { examples } from "@/lib/assistant-copy";

const button = "inline-flex justify-center rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-60";

export default function AssistantWorkflow({ newsletter, locale }) {
	const [text, setText] = useState("");
	const [result, setResult] = useState(null);
	const [pending, start] = useTransition();
	function prepare() {
		start(async () => {
			try {
				setResult(await prepareWorkflow(newsletter, text));
			} catch {
				setResult({ error: "connection" });
			}
		});
	}
	return (
		<section id="assistant" aria-busy={pending} className="scroll-mt-20 space-y-3 rounded-2xl border border-violet-300 bg-gradient-to-br from-violet-100 via-violet-50 to-white p-4 text-slate-950 sm:p-6">
			<div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-violet-800">
				<span className="flex items-center gap-2"><Sparkles size={20} />GuestMail AI</span>
				<Link className="underline underline-offset-4" href="/?guide=1#agents">AI assistants ↗</Link>
			</div>
			<h2 className="text-xl font-semibold tracking-tight sm:text-2xl">What would you like to automate?</h2>
			<p className="text-sm">Choose a new booking, signup or tag. Describe the email and when to send it. Leave out personal details. Nothing is sent until you review and turn it on.</p>
			{result?.id ? (
				<div role="status" className="space-y-2 rounded-xl bg-white p-4 text-sm">
					<strong className="text-violet-800">Draft saved · Off</strong>
					<h3 data-no-translate="">{result.name}</h3>
					<p className="flex flex-wrap gap-2"><span>{result.trigger === "booking" ? "New booking" : result.trigger === "tag" ? "Tag added" : "Newsletter signup"}</span><span data-no-translate="">{result.tag}</span> → <span>{result.hours ? result.hours + " h" : "Immediately"}</span></p>
					<div data-no-translate="" className="break-words border-t pt-2"><strong>{result.subject}</strong><p className="whitespace-pre-line">{result.body}</p></div>
					<Link className={button} href={`/automations/${result.id}`}>Review draft</Link>
					<button className="mx-3 underline" onClick={() => { setResult(null); setText(""); }}>Start another draft</button>
				</div>
			) : (
				<>
					<textarea aria-label={locale === "es" ? spanish["Automation request"] : "Automation request"} placeholder={locale === "es" ? spanish["When a new booking arrives…"] : "When a new booking arrives…"} className="block w-full resize-y rounded-xl border border-violet-200 bg-white p-3 text-base outline-violet-600" rows={2} maxLength={700} disabled={pending} value={text} onChange={(event) => { setText(event.target.value); setResult(null); }} />
					<div className="flex flex-wrap items-center gap-2">
						{examples.map(([label, en]) => <button key={label} disabled={pending} className="rounded-full border border-violet-200 bg-white px-3 py-1.5 text-sm hover:bg-violet-100" onClick={() => { setText(locale === "es" ? spanish[en] : en); setResult(null); }}>{label}</button>)}
						<button className={button + " w-full sm:ml-auto sm:w-auto"} disabled={pending || text.trim().length < 8} onClick={prepare}>{pending ? "Preparing draft…" : "Prepare draft"}</button>
					</div>
					{result?.error && <p role="alert" className="text-sm text-red-800">{result.message || (result.error === "busy" ? "The writing assistant is busy. Try again or choose an example." : result.error === "copy" ? "Please rephrase the message for your guest. No draft was saved." : result.error === "venue" ? "Set up your venue before using the booking trigger." : result.error === "scope" ? "Try a new booking, signup or tag, with one email and an optional delay in hours or days." : result.error === "limit" ? "Please wait a minute." : "Check Automations before trying again.")}</p>}
				</>
			)}
		</section>
	);
}
