"use client";

import { useEffect, useState } from "react";
import { describeCall, failureWorthShowing } from "@/lib/api-activity";
import { useI18n } from "@/lib/i18n";
import { loadPercent, loadState } from "@/lib/load-progress";
import { useLoadState } from "@/components/LoadingBar";

/**
 * One sign for every page: a bar while data is being read, and a cover while
 * something is saved or deleted until the page shows the new data, so that
 * nothing is tapped twice.
 */
export default function ApiActivity() {
  const { t } = useI18n();
  const [sign, setSign] = useState({ saving: false });
  const [failed, setFailed] = useState(false);
  const { busy, percent } = useLoadState();

  useEffect(() => {
    const original = window.fetch;
    let total = 0;
    let writes = 0;
    let saving = false;
    // The calls of one round, from the first until none is left
    let started = 0;
    let asked = 0;
    let answered = 0;
    let timer = 0;
    const measure = () => loadState.set({ busy: true, percent: Math.max(loadState.get().percent, loadPercent(answered, asked, Date.now() - started)) });
    const begin = () => {
      if (total === 0) {
        window.clearInterval(timer);
        started = Date.now();
        asked = answered = 0;
        loadState.set({ busy: true, percent: 0 });
        timer = window.setInterval(measure, 150);
      }
      asked += 1;
    };
    const end = () => {
      window.clearInterval(timer);
      // The full bar stays for a moment
      loadState.set({ busy: false, percent: 100 });
      timer = window.setTimeout(() => loadState.set({ busy: false, percent: 0 }), 400);
    };
    const show = () => {
      // Stays covered through the reload that follows a save
      saving = total > 0 && (saving || writes > 0);
      setSign({ saving });
    };
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      const method = init?.method ?? (input instanceof Request ? input.method : "GET");
      const call = describeCall(url, { method }, window.location.origin);
      if (!call) return original(input, init);
      begin();
      total += 1;
      if (call.write) {
        writes += 1;
        setFailed(false);
      }
      show();
      try {
        const res = await original(input, init);
        if (failureWorthShowing(call, res.status)) setFailed(true);
        return res;
      } catch (err) {
        if (failureWorthShowing(call, 0)) setFailed(true);
        throw err;
      } finally {
        answered += 1;
        // A moment for the page to start reloading before this counts as done
        window.setTimeout(() => {
          total -= 1;
          if (total === 0) end();
          if (call.write) writes -= 1;
          show();
        }, 100);
      }
    };
    return () => { window.fetch = original; window.clearInterval(timer); };
  }, []);

  return (
    <>
      {(busy || percent > 0) && (
        <div aria-hidden className="pointer-events-none fixed top-0 inset-x-0 z-[201]">
          <div className="h-1.5 bg-gray-700"><div className="loading-stripes h-full bg-green-500 transition-[width] duration-300" style={{ width: `${percent}%` }} /></div>
          <p className="mx-auto mt-1 w-fit rounded-full bg-gray-900/90 px-3 py-1 text-xs font-semibold text-white tabular-nums shadow-lg">{t("loading")} {percent}%</p>
        </div>
      )}
      {sign.saving && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40" role="status">
          <div className="flex items-center gap-3 rounded-xl bg-gray-800 px-5 py-4 text-white shadow-xl">
            <span className="h-5 w-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            {t("processing")}
          </div>
        </div>
      )}
      {failed && (
        <div role="alert" className="fixed bottom-4 inset-x-4 z-[202] mx-auto max-w-md flex items-center gap-3 rounded-xl bg-red-700 p-4 text-sm text-white shadow-xl">
          <span className="flex-1">{t("actionFailed")}</span>
          <button type="button" onClick={() => setFailed(false)} className="rounded-lg bg-white/20 px-3 py-1">{t("closeView")}</button>
        </div>
      )}
    </>
  );
}
