"use client";

import { useEffect, useState } from "react";

export default function OfferWindow({ end, children }) {
	const [expired, setExpired] = useState(false);
	useEffect(() => {
		if (!end) return;
		let timer;
		function check() {
			clearTimeout(timer);
			const left = end - Date.now();
			setExpired(left <= 0);
			if (left > 0) timer = setTimeout(check, Math.min(left, 86400000));
		}
		check();
		document.addEventListener("visibilitychange", check);
		return () => {
			clearTimeout(timer);
			document.removeEventListener("visibilitychange", check);
		};
	}, [end]);
	return expired ? null : children;
}
