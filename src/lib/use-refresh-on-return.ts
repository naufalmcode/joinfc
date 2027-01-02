"use client";

import { useEffect, useRef } from "react";

/**
 * Reads the data again when the page is opened again, for example after
 * switching back from WhatsApp, without reloading the whole page.
 */
export function useRefreshOnReturn(load: () => unknown) {
  const latest = useRef(load);
  useEffect(() => { latest.current = load; });
  useEffect(() => {
    const again = () => {
      // Offline or failed: what is on screen stays
      if (document.visibilityState === "visible") Promise.resolve(latest.current()).catch(() => {});
    };
    const restored = (e: PageTransitionEvent) => { if (e.persisted) again(); };
    document.addEventListener("visibilitychange", again);
    window.addEventListener("pageshow", restored);
    return () => {
      document.removeEventListener("visibilitychange", again);
      window.removeEventListener("pageshow", restored);
    };
  }, []);
}
