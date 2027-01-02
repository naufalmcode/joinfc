"use client";

import { WhenLoaded } from "@/components/LoadingBar";
import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import { useCallback, useEffect, useState } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import { useI18n } from "@/lib/i18n";
import FormationEditor, { builtInFormations, type SavedFormation } from "./FormationEditor";
import FormationPitch from "@/components/FormationPitch";
import StrategyModal from "@/components/StrategyModal";
import { positionsFromSlots } from "@/lib/custom-formation";

const btn = "px-3 py-1.5 rounded text-xs font-medium text-white transition";

export default function FormationsPage() {
  const { t } = useI18n();
  const [own, setOwn] = useState<SavedFormation[]>([]);
  const [open, setOpen] = useState<{ start: SavedFormation; editing: boolean } | null>(null);
  const [removing, setRemoving] = useState<SavedFormation | null>(null);
  const [watching, setWatching] = useState<SavedFormation | null>(null);
  const [strategy, setStrategy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/formations");
      const data = await res.json();
      if (!data.success) throw new Error();
      setOwn(data.data);
      setError("");
    } catch {
      setError(t("somethingWrong"));
    }
  }, [t]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- the state is set after the request
  useEffect(() => { load(); }, [load]);
  useRefreshOnReturn(load);

  async function remove() {
    const target = removing;
    setRemoving(null);
    if (!target) return;
    await fetch(`/api/formations/${target.id}`, { method: "DELETE" }).catch(() => {});
    await load();
  }

  const card = (f: SavedFormation, mine: boolean) => (
    <div key={f.id} className="bg-gray-800 rounded-xl p-3 flex flex-col gap-2">
      <div>
        <p className="text-white font-semibold break-words">{f.name}</p>
        <p className="text-white text-xs">{t(f.gameType)} · {f.slots.length}</p>
      </div>
      <FormationPitch slots={f.slots} />
      <div className="mt-auto flex flex-wrap gap-2">
        <button type="button" onClick={() => setWatching(f)} className={`${btn} bg-green-600 hover:bg-green-700`}>▶ {t("strategyLabel")}</button>
        {mine && <button type="button" onClick={() => setOpen({ start: f, editing: true })} className={`${btn} bg-blue-600 hover:bg-blue-700`}>{t("edit")}</button>}
        <button type="button" onClick={() => setOpen({ start: f, editing: false })} className={`${btn} bg-gray-600 hover:bg-gray-500`}>{t("formationCopy")}</button>
        {mine && <button type="button" onClick={() => setRemoving(f)} className={`${btn} bg-red-700 hover:bg-red-600`}>{t("delete")}</button>}
      </div>
    </div>
  );
  const grid = "grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-white">{t("formations")}</h1>
        {!open && (
          <button type="button" onClick={() => setOpen({ start: builtInFormations()[0], editing: false })} className="px-4 py-2 admin-btn-primary rounded-lg text-sm font-medium">
            + {t("formationNew")}
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
      {open ? (
        <FormationEditor key={`${open.start.id}${open.editing}`} start={open.start} editing={open.editing}
          onCancel={() => setOpen(null)} onSaved={() => { setOpen(null); load(); }} />
      ) : (
        <>
          <section>
            <h2 className="text-white font-semibold mb-3">{t("formationsOwn")}</h2>
            {own.length === 0 ? <WhenLoaded><p className="text-white text-sm">{t("formationsNone")}</p></WhenLoaded> : <div className={grid}>{own.map((f) => card(f, true))}</div>}
          </section>
          <section>
            <h2 className="text-white font-semibold mb-3">{t("formationsBuiltIn")}</h2>
            <div className={grid}>{builtInFormations().map((f) => card(f, false))}</div>
          </section>
        </>
      )}
      {watching && (
        <StrategyModal title={`${t("formationLabel")} ${watching.name}`} gameType={watching.gameType} positions={positionsFromSlots(watching.gameType, watching.slots, [])}
          strategy={strategy} onChange={setStrategy} onClose={() => setWatching(null)} />
      )}
      <ConfirmModal open={!!removing} message={`${t("formationDeleteAsk")} ${removing?.name ?? ""}?`} confirmText={t("delete")} cancelText={t("cancel")}
        onConfirm={remove} onCancel={() => setRemoving(null)} />
    </div>
  );
}
