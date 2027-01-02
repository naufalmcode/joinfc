"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { IDLE, loadState } from "@/lib/load-progress";

export const useLoadState = () => useSyncExternalStore(loadState.subscribe, loadState.get, () => IDLE);

/** A moving bar with a percentage, where the data will appear. */
export default function LoadingBar() {
  const { t } = useI18n();
  const { percent } = useLoadState();
  return (
    <div className="w-full max-w-xs mx-auto py-6 px-4" role="progressbar" aria-label={t("loading")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <div className="flex justify-between text-sm text-white mb-2"><span>{t("loading")}</span><span className="font-bold tabular-nums">{percent}%</span></div>
      <div className="h-3 rounded-full bg-gray-700 overflow-hidden">
        <div className="loading-stripes h-full min-w-3 rounded-full bg-green-500 transition-[width] duration-300" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** For "nothing here yet": only says so once the data has really been read. */
export function WhenLoaded({ children }: { children: ReactNode }) {
  const { busy } = useLoadState();
  // The page starts reading just after it is first drawn
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setStarted(true), 200);
    return () => clearTimeout(timer);
  }, []);
  return busy || !started ? <LoadingBar /> : <>{children}</>;
}
