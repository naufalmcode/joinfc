"use client";

import { useState } from "react";
import { apiErrorText, useI18n } from "@/lib/i18n";
import { buildPositions, FORMATIONS, GAME_TYPES, ROLES, type GameType } from "@/lib/formations";
import {
  checkFormation, FORMATION_NAME_MAX, PLAYER_RANGE, POSITION_NAME_MAX, slotsFromPositions, tooClose, type Slot,
} from "@/lib/custom-formation";
import FormationPitch, { place } from "@/components/FormationPitch";

export interface SavedFormation {
  id: string;
  name: string;
  gameType: GameType;
  slots: Slot[];
}

export const builtInFormations = (): SavedFormation[] => [
  ...(["miniSoccer", "football"] as const).flatMap((gameType) => FORMATIONS[gameType].map((f) => ({
    id: `${gameType}-${f.id}`, name: f.id, gameType, slots: slotsFromPositions(buildPositions(gameType, f.id, []), gameType),
  }))),
  { id: "futsal-5", name: "5", gameType: "futsal" as const, slots: slotsFromPositions(buildPositions("futsal", "5", []), "futsal") },
];

/** A new player, put on the first free place. */
function extraSlot(gameType: GameType, slots: Slot[]): Slot {
  const { role, name } = ROLES[gameType][1];
  for (let y = 0.25; y <= 0.9; y += 0.1) {
    for (const x of [0.5, 0.2, 0.8, 0.35, 0.65]) {
      const slot = { role, name, x, y: Math.round(y * 100) / 100 };
      if (!slots.some((s) => tooClose(s, slot))) return slot;
    }
  }
  return { role, name, x: 0.5, y: 0.5 };
}

const ic = "w-full px-3 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";

/** Draws a formation. `start` is the saved one being changed, or what a new one begins as. */
export default function FormationEditor({ start, editing, onSaved, onCancel }: {
  start: SavedFormation;
  editing: boolean;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(editing ? start.name : "");
  const [gameType, setGameType] = useState(start.gameType);
  const [slots, setSlots] = useState(start.slots);
  const [selected, setSelected] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState("");

  const [min, max] = PLAYER_RANGE[gameType];
  const problem = checkFormation(name || "x", gameType, slots);
  const current = selected === null ? undefined : slots[selected];
  const change = (index: number, slot: Slot) => setSlots((list) => list.map((s, i) => (i === index ? slot : s)));

  function copy(from: SavedFormation) {
    setGameType(from.gameType);
    setSlots(from.slots);
    setSelected(null);
  }

  function resize(count: number) {
    setSelected(null);
    setSlots((list) => {
      const next = [...list];
      while (next.length > count) next.splice(next.findLastIndex((s) => s.role !== "kiper"), 1);
      while (next.length < count) next.push(extraSlot(gameType, next));
      return next;
    });
  }

  function chooseRole(role: string) {
    if (selected === null || !current) return;
    const known = ROLES[gameType].find((r) => r.role === role);
    change(selected, place({ x: current.x, y: current.y, ...(known ? { role, name: known.name } : { name: "" }) }, current.x, current.y));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setServerError("");
    try {
      const res = await fetch(editing ? `/api/formations/${start.id}` : "/api/formations", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, gameType, slots }),
      });
      const data = await res.json();
      if (data.success) onSaved();
      else setServerError(apiErrorText(t, data.error, "somethingWrong"));
    } catch {
      setServerError(t("somethingWrong"));
    }
    setSaving(false);
  }

  return (
    <form onSubmit={save} className="bg-gray-800 rounded-xl p-4 sm:p-6 grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-white">{editing ? t("formationEdit") : t("formationNew")}</h2>
        <label className="block text-gray-300 text-sm">{t("formationName")}
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={FORMATION_NAME_MAX} required className={`${ic} mt-1`} />
        </label>
        <label className="block text-gray-300 text-sm">{t("gameTypeLabel")}
          <select value={gameType} onChange={(e) => copy(builtInFormations().find((f) => f.gameType === e.target.value)!)} className={`${ic} mt-1`}>
            {GAME_TYPES.map((type) => <option key={type} value={type}>{t(type)}</option>)}
          </select>
        </label>
        {min < max && (
          <label className="block text-gray-300 text-sm">{t("teamSizeLabel")}
            <select value={slots.length} onChange={(e) => resize(Number(e.target.value))} className={`${ic} mt-1`}>
              {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
        )}
        <label className="block text-gray-300 text-sm">{t("formationStartFrom")}
          <select value="" onChange={(e) => { const from = builtInFormations().find((f) => f.id === e.target.value); if (from) copy(from); }} className={`${ic} mt-1`}>
            <option value="">—</option>
            {builtInFormations().filter((f) => f.gameType === gameType).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
        </label>

        {problem && <p className="text-yellow-300 text-sm">⚠️ {t(problem.error)}</p>}
        {serverError && <p role="alert" className="text-red-400 text-sm">{serverError}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" disabled={saving || !!problem} className="px-4 py-2 admin-btn-primary rounded-lg text-sm font-medium disabled:opacity-50">
            {saving ? t("loading") : t("save")}
          </button>
          <button type="button" onClick={() => copy(start)} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm">{t("formationReset")}</button>
          <button type="button" onClick={onCancel} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm">{t("cancel")}</button>
        </div>
      </div>

      <div className="max-w-sm w-full mx-auto">
        <FormationPitch slots={slots} selected={selected} onSelect={setSelected} onMove={change} />
        <p className="text-gray-400 text-xs mt-2">{t("formationMoveHint")}</p>
        <div className="bg-gray-700/60 rounded-lg p-3 mt-2 min-h-28">
          {!current || selected === null ? (
            <p className="text-gray-400 text-sm">{t("formationPickHint")}</p>
          ) : current.role === "kiper" ? (
            <p className="text-gray-300 text-sm">{t("formationKeeperHint")}</p>
          ) : gameType === "futsal" ? (
            <p className="text-gray-300 text-sm">{t("formationFutsalHint")}</p>
          ) : (
            <div className="space-y-2">
              <label className="block text-gray-300 text-sm">{t("position")}
                <select value={current.role ?? ""} onChange={(e) => chooseRole(e.target.value)} className={`${ic} mt-1`}>
                  {ROLES[gameType].slice(1).map((r) => <option key={r.role} value={r.role}>{r.name}</option>)}
                  <option value="">{t("positionOther")}</option>
                </select>
              </label>
              {!current.role && (
                <input value={current.name} onChange={(e) => change(selected, { ...current, name: e.target.value })}
                  maxLength={POSITION_NAME_MAX} placeholder={t("positionName")} aria-label={t("positionName")} className={ic} />
              )}
            </div>
          )}
        </div>
      </div>
    </form>
  );
}
