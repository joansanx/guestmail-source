"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Check, Copy, Mail } from "lucide-react";
import IconBrand, { AGENTS } from "@/components/IconBrand";
import { Button } from "@/components/ui/button";

const tools = [{ id: "panel", name: "GuestMail AI" }, ...AGENTS, { id: "claude-code", name: "Claude Code" }];

export default function GuideCampaign({ setupPath, preview }) {
	const [tool, select] = useState("panel");
	const [hotel, setHotel] = useState(true);
	const [status, report] = useState("");
	const prompt = useRef(null);
	const manual = tool === "panel";
	const key = ["cursor", "codex", "claude-code"].includes(tool);

	async function copy() {
		try {
			await navigator.clipboard.writeText(prompt.current.innerText);
			report("Copied");
		} catch {
			window.getSelection()?.selectAllChildren(prompt.current);
			report("Select the text and copy it manually.");
		}
	}

	return (
		<section className="space-y-5 rounded-2xl border bg-muted/25 p-4 sm:p-6">
			<div className="space-y-1">
				<h2 className="text-2xl font-semibold tracking-tight">Create your first campaign</h2>
				<p className="text-sm text-muted-foreground">Start in GuestMail AI or choose an AI assistant to help write your draft.</p>
			</div>
			<div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
				{tools.map(({ id, name }) => (
					<button key={id} type="button" aria-pressed={tool === id} onClick={() => { select(id); report(""); }}
						className="flex items-center gap-2 rounded-xl border bg-background p-3 text-left text-sm font-medium hover:border-foreground/50 aria-pressed:border-foreground aria-pressed:ring-1 aria-pressed:ring-foreground sm:flex-col sm:items-start sm:gap-4">
						{id === "panel" ? <Mail className="size-5" /> : <IconBrand brand={id === "claude-code" ? "claude" : id} className="size-5" />}
						{name}
					</button>
				))}
			</div>
			<div className="grid gap-5 rounded-xl border bg-background p-5 md:grid-cols-2">
				<div className="space-y-4 text-sm">
					<h3 className="text-base font-semibold">{tools.find(({ id }) => id === tool).name}</h3>
					<ol className="list-decimal space-y-3 pl-5 marker:text-muted-foreground">
						<li>{setupPath ? <a href={setupPath} className="underline underline-offset-4">Add your venue and sender details</a> : "Check the selected venue and sender."}</li>
						{manual ? <>
							<li>Open Campaigns, create a draft and choose a template.</li>
							<li>Adapt the example. Preview it on mobile and check every link.</li>
						</> : <>
							<li><a className="inline-flex items-center gap-1 underline underline-offset-4" href={`/docs/mcp#${tool}`} target="_blank" rel="noopener noreferrer">Open connection instructions<ArrowUpRight className="size-4" /></a>
								<p className="mt-1 text-muted-foreground">{key ? "Use a full access API key in the tool settings. Never paste it into a chat." : "Sign in to GuestMail AI and review the permissions before allowing access."}</p>
							</li>
							<li>{preview ? "Preview only. Try the prompt without connecting real accounts." : "Paste the prompt into your assistant. Review the draft in GuestMail AI."}</li>
						</>}
					</ol>
				</div>
				<div className="space-y-3 border-t pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5">
					<div className="flex gap-1">
						{["Hotel", "Restaurant"].map((label, index) => <Button key={label} size="sm" aria-pressed={hotel === !index} variant={hotel === !index ? "default" : "outline"} onClick={() => { setHotel(!index); report(""); }}>{label}</Button>)}
					</div>
					<p ref={prompt} className="rounded-lg bg-muted/60 p-4 text-sm leading-relaxed">
						{manual ? (hotel ? "Planning another stay? Reply with your dates and we’ll help you choose a room." : "Coming back for dinner? Reply with your preferred date and party size so we can check availability.") : (hotel ? "Draft a short email in GuestMail AI inviting past guests to return. Ask for the hotel name and booking link first. Include a subject line. Do not invent offers, select recipients, schedule or send." : "Draft a short email in GuestMail AI inviting diners back. Ask for the confirmed menu and reservation link first. Include a subject line. Do not invent prices, select recipients, schedule or send.")}
					</p>
					<Button onClick={copy} variant="outline">{status === "Copied" ? <Check /> : <Copy />}{manual ? "Copy example" : "Copy prompt"}</Button>
					<span className="ml-2 text-sm" role="status">{status}</span>
				</div>
			</div>
			<p className="text-sm text-muted-foreground">Before sending, check permission to contact your audience, the recipient count and the booking link.</p>
		</section>
	);
}
