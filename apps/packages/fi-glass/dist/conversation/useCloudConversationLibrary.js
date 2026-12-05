import { useCallback, useEffect, useState } from "react";
import { migrateConversationLibrary } from "./migrateConversationLibrary.js";
// src/conversation/useCloudConversationLibrary.ts
const DEFAULT_RETRY_DELAYS_MS = [
	5e3,
	15e3,
	3e4,
	6e4
];
const DEFAULT_SLOW_AFTER_MS = 4e3;
/**
* Hands a shell its conversation store while the cloud one is reached: local until the
* local→cloud migration settles, then remote; an unreachable server retries with backoff.
*
* @returns `status` tells the UI the truth about where writes land right now; `slow` flips
* when connecting outlasts `slowAfterMs` (a scale-to-zero cold start); `retry` reconnects now.
*/
function useCloudConversationLibrary({ local, remote, enabled, scopeKey, retryDelaysMs = DEFAULT_RETRY_DELAYS_MS, slowAfterMs = DEFAULT_SLOW_AFTER_MS }) {
	const [settledFor, setSettledFor] = useState(null);
	const [failedFor, setFailedFor] = useState(null);
	const [attempt, setAttempt] = useState(0);
	const [slow, setSlow] = useState(false);
	const active = enabled && scopeKey !== null;
	const settled = active && settledFor === scopeKey;
	const failed = active && !settled && failedFor === scopeKey;
	useEffect(() => {
		if (!active || settled) return;
		let cancelled = false;
		const slowTimer = setTimeout(() => {
			if (!cancelled) setSlow(true);
		}, slowAfterMs);
		(async () => {
			try {
				await migrateConversationLibrary(local, remote);
				await migrateConversationLibrary(local, remote);
				if (cancelled) return;
				setFailedFor(null);
				setSettledFor(scopeKey);
			} catch (error) {
				if (cancelled) return;
				console.error("fi-glass: cloud conversation store unreachable, staying local", error);
				setFailedFor(scopeKey);
			} finally {
				clearTimeout(slowTimer);
				if (!cancelled) setSlow(false);
			}
		})();
		return () => {
			cancelled = true;
			clearTimeout(slowTimer);
			setSlow(false);
		};
	}, [
		active,
		settled,
		scopeKey,
		local,
		remote,
		attempt,
		slowAfterMs
	]);
	const [failures, setFailures] = useState(0);
	if (settled && failures !== 0) setFailures(0);
	useEffect(() => {
		if (!failed) return;
		const delay = retryDelaysMs[Math.min(failures, retryDelaysMs.length - 1)];
		const timer = setTimeout(() => {
			setFailures((n) => n + 1);
			setAttempt((n) => n + 1);
		}, delay);
		return () => clearTimeout(timer);
	}, [
		failed,
		failures,
		retryDelaysMs
	]);
	const retry = useCallback(() => {
		setFailedFor(null);
		setFailures(0);
		setAttempt((n) => n + 1);
	}, []);
	if (!active) return {
		library: local,
		status: "local",
		slow: false,
		retry
	};
	if (settled) return {
		library: remote,
		status: "cloud",
		slow: false,
		retry
	};
	return {
		library: local,
		status: failed ? "unreachable" : "connecting",
		slow,
		retry
	};
}
export { useCloudConversationLibrary };

//# sourceMappingURL=useCloudConversationLibrary.js.map