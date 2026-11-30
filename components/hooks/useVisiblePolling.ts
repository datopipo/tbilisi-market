"use client";

import { useEffect, useRef } from "react";

/**
 * Runs `task` now and every `intervalMs` while the page is visible. Polling pauses in
 * background tabs and resumes, with an immediate refresh, when the tab is shown again.
 * Each visitor's tab costs a server request (and a storage read) per tick, so hidden tabs
 * must not keep polling. Pass `enabled: false` to stop entirely; change `restartKey` to
 * run immediately and restart the interval (for example when a filter changes). Boards that must
 * notice new orders in a background tab pass `hiddenIntervalMs` for a slower hidden-tab rate.
 */
export function useVisiblePolling(task: () => unknown, intervalMs: number, enabled = true, restartKey?: unknown, hiddenIntervalMs?: number) {
  const latest = useRef(task);
  latest.current = task;

  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    const run = () => { void Promise.resolve().then(() => latest.current()).catch(() => { /* the task reports its own errors */ }); };
    const schedule = (ms: number | undefined, immediately: boolean) => {
      if (timer !== undefined) { window.clearInterval(timer); timer = undefined; }
      if (ms === undefined) return;
      if (immediately) run();
      timer = window.setInterval(run, ms);
    };
    // Visible: refresh now, then every intervalMs. Hidden: every hiddenIntervalMs if given, else pause.
    const onVisibility = () => (document.visibilityState === "visible" ? schedule(intervalMs, true) : schedule(hiddenIntervalMs, false));
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => { schedule(undefined, false); document.removeEventListener("visibilitychange", onVisibility); };
  }, [intervalMs, enabled, restartKey, hiddenIntervalMs]);
}
