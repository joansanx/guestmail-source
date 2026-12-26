"use client";

import { useState } from "react";
import { saveNotifications } from "@/app/(app)/newsletters/actions";
import CardSettings, { RowSettings } from "@/components/CardSettings";
import { Segmented } from "@/components/FieldsTheme";
import { toast } from "@/lib/toast";

// guestmail: a newsletter's signup email (lib/signup-notice.js), on or off. It goes to the owner, as the summary does.
// cap: how many go out in an hour (lib/signup-notice-rules.js).
export default function CardSignupEmail({ newsletterId, notice: savedNotice, cap, stagger }) {
	const [notice, setNotice] = useState(savedNotice);

	async function choose(value) {
		if (value === notice) return;
		const previous = notice;
		setNotice(value);
		const result = await saveNotifications(newsletterId, { signups: value });
		if (result?.error) {
			setNotice(previous);
			toast.error(result.error);
			return;
		}
		toast.success(value === "off" ? "Signup emails turned off" : "You'll get an email for each new signup");
	}

	return (
		<CardSettings title="New signup email" stagger={stagger}>
			<RowSettings label="Each signup" hint={describe(notice, cap)}>
				<div className="max-w-48">
					<Segmented label="Each signup" size="sm" value={notice} onChange={choose} options={OPTIONS} />
				</div>
			</RowSettings>
		</CardSettings>
	);
}

function describe(notice, cap) {
	if (notice === "off") return "GuestMail AI won't email you when someone signs up to this newsletter.";
	return `An email to the address you sign in with for each new contact who signs up through your forms, as it happens. At most ${cap} an hour.`;
}

const OPTIONS = [
	{ value: "each", label: "On", content: "On" },
	{ value: "off", label: "Off", content: "Off" },
];
