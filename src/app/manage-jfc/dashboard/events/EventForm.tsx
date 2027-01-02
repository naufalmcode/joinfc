"use client";

import { useEffect, useState } from "react";
import { feeDigits, groupThousands } from "@/lib/rupiah";
import { useI18n } from "@/lib/i18n";
import InfoTip from "./InfoTip";
import MatchGuide from "@/components/MatchGuide";
import { DateInput, TimeInput } from "@/components/DateTimeInputs";
import { goalkeeperPosition, parseMatchPositions, parsePrefs, totalSlots, type MatchPosition, type ChoiceMode } from "@/lib/team-split";
import { FUTSAL_FORMATIONS, positionsFromSlots, sameFormation } from "@/lib/custom-formation";
import type { SavedFormation } from "../formations/FormationEditor";
import { buildPositions, FORMATIONS, FUTSAL_ON_FIELD, GAME_TYPES, isGameType, matchFormation, newPositionId, positionIdFor, LEGACY_ROLES, ROLES, sizeOf, TEAM_SIZES, type GameType } from "@/lib/formations";
import { cleanEventType, customEventTypes, eventTypeName, EVENT_TYPE_MAX, INTERNAL, SPARRING } from "@/lib/event-type";
import { EMPTY_BANK_ACCOUNT, parseBankAccount, serializeBankAccount, type BankAccount } from "@/lib/bank-account";
import { fromTimeInputs, toTimeInputs } from "@/lib/event-time";
import { SURFACES } from "@/lib/surface";
import StrategyModal from "@/components/StrategyModal";
import { cleanStrategy, strategiesFor } from "@/lib/team-strategy";
import StrategySelect from "@/components/StrategySelect";

export interface EditableEvent {
  id: string;
  title: string;
  description: string | null;
  location: string;
  locationUrl: string | null;
  eventDate: string;
  endDate: string | null;
  bankAccount: string;
  fee: number | null;
  opponent: string | null;
  eventType: string | null;
  surface: string | null;
  strategy: string | null;
  maxPlayers: number;
  maxGoalkeepers: number;
  gameType: string | null;
  matchMode: boolean;
  teamCount: number;
  matchPositions: string;
  choiceMode: string;
  registrations: { positionPrefs: string; status: string }[];
}

const EMPTY_FORM = {
  description: "", location: "", locationUrl: "", date: "", startTime: "", endTime: "",
  bank: EMPTY_BANK_ACCOUNT, fee: null as number | null,
  hasOpponent: false, opponent: "", eventType: INTERNAL as string, surface: "", strategy: "",
  maxPlayers: 22, maxGoalkeepers: 3,
  gameType: null as GameType | null, matchMode: false, teamCount: 2, choiceMode: "rankAll" as ChoiceMode,
  matchPositions: [] as MatchPosition[],
};

// An emptied number input is kept as NaN (not 0) so it can be cleared and retyped.
function numberInputValue(n: number) {
  return Number.isNaN(n) ? "" : n;
}

const DEFAULT_FORMATION: Record<GameType, string> = { futsal: "5", miniSoccer: "2-3-1", football: "4-4-2" };
const FUTSAL_SIZES = Array.from({ length: 11 }, (_, i) => String(FUTSAL_ON_FIELD + i));

/** The title is picked from a list; Sparing and Internal are always on it. */
function typeFromTitle(title: string): string {
  const type = cleanEventType(title);
  return type === SPARRING || type === INTERNAL ? type : title;
}

function toForm(ev: EditableEvent): typeof EMPTY_FORM {
  return {
    description: ev.description || "",
    location: ev.location,
    locationUrl: ev.locationUrl || "",
    ...toTimeInputs(ev.eventDate, ev.endDate),
    // Unreadable old text goes to the bank name so the admin can sort it out
    bank: parseBankAccount(ev.bankAccount) ?? { ...EMPTY_BANK_ACCOUNT, bankName: ev.bankAccount },
    fee: ev.fee,
    hasOpponent: !!ev.opponent,
    opponent: ev.opponent || "",
    surface: ev.surface || "",
    strategy: ev.strategy || "",
    eventType: typeFromTitle(ev.title),
    maxPlayers: ev.maxPlayers,
    maxGoalkeepers: ev.maxGoalkeepers,
    gameType: isGameType(ev.gameType) ? ev.gameType : null,
    matchMode: ev.matchMode,
    teamCount: ev.teamCount,
    choiceMode: (ev.choiceMode as ChoiceMode) || "rankAll",
    matchPositions: parseMatchPositions(ev.matchPositions),
  };
}

/** Creates an event, or edits the given one. */
export default function EventForm({ event, onSaved, onCancel }: {
  event?: EditableEvent;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState(() => (event ? toForm(event) : EMPTY_FORM));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [drawn, setDrawn] = useState<SavedFormation[]>([]);
  const [earlierTypes, setEarlierTypes] = useState<string[]>([]);
  const [earlierBanks, setEarlierBanks] = useState<BankAccount[]>([]);
  const [watching, setWatching] = useState(false);
  // True while the admin types the name of a new type
  const [newType, setNewType] = useState(false);

  const loadChoices = () => {
    fetch("/api/events").then((res) => res.json()).then((data) => {
      if (!data.success) return;
      setEarlierTypes(customEventTypes(data.data.map((e: { title: string }) => ({ eventType: cleanEventType(e.title) }))));
    }).catch(() => {});
    // Only the accounts still marked active are offered
    fetch("/api/bank-accounts").then((res) => res.json()).then((data) => data.success && setEarlierBanks(data.data.filter((b: { active: boolean }) => b.active))).catch(() => {});
  };
  useEffect(() => { loadChoices(); }, []);

  useEffect(() => {
    // Without them the built-in formations still work
    fetch("/api/formations").then((res) => res.json()).then((data) => data.success && setDrawn(data.data)).catch(() => {});
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { bank, date, startTime, endTime, hasOpponent, ...rest } = form;
    const payload = {
      ...rest,
      title: eventTypeName(form.eventType).trim(),
      opponent: hasOpponent ? form.opponent : "",
      gameType: form.matchMode ? form.gameType : null,
      ...fromTimeInputs(date, startTime, endTime),
      bankAccount: serializeBankAccount(bank),
      maxPlayers: Number(form.maxPlayers) || 0,
      maxGoalkeepers: Number(form.maxGoalkeepers) || 0,
      teamCount: Number(form.teamCount) || 0,
      matchPositions: form.matchPositions
        .filter((p) => p.name.trim())
        .map((p) => ({ ...p, name: p.name.trim(), perTeam: Number(p.perTeam) || 0 })),
    };

    try {
      const res = await fetch(event ? `/api/events/${event.id}` : "/api/events", {
        method: event ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      if (!event) setForm(EMPTY_FORM);
      if (!event) loadChoices();
      setNewType(false);
      onSaved();
    } catch (err) {
      // Keep what was typed so the admin can try again
      setError(t("saveFailed") + ((err instanceof Error && err.message) || "Error"));
    } finally {
      setLoading(false);
    }
  }

  function updateBank(patch: Partial<BankAccount>) {
    setForm((f) => ({ ...f, bank: { ...f.bank, ...patch } }));
  }

  function updatePosition(index: number, patch: Partial<MatchPosition>) {
    setForm((f) => ({
      ...f,
      matchPositions: f.matchPositions.map((p, i) => (i === index ? { ...p, ...patch } : p)),
    }));
  }

  // Positions keep their id, so what people already chose stays valid
  const original = event ? parseMatchPositions(event.matchPositions) : [];
  function chooseFormation(gameType: GameType, formation: string) {
    setForm((f) => {
      let positions = buildPositions(gameType, formation, f.matchPositions, original);
      // Another futsal team size keeps the drawn places
      if (gameType === "futsal") positions = positions.map((p) => ({ ...p, spots: f.matchPositions.find((o) => o.role === p.role)?.spots }));
      // Each kind of game has strategies of its own
      const strategy = cleanStrategy(f.strategy);
      return { ...f, gameType, matchPositions: positions, strategy: f.gameType !== gameType && strategy && !strategiesFor(gameType).includes(strategy) ? "" : f.strategy };
    });
  }
  /** Everybody in a team; for futsal that includes those who take turns. */
  const teamSize = form.matchPositions.reduce((n, p) => n + (Number(p.perTeam) || 0), 0);
  const ownFormations = [
    // The first futsal formation is the default, which needs no places of its own
    ...(form.gameType === "futsal" ? FUTSAL_FORMATIONS.slice(1).map((f) => ({ id: f.id, name: f.id, gameType: "futsal" as const, slots: f.slots })) : []),
    ...drawn.filter((d) => d.gameType === form.gameType && (d.gameType !== "miniSoccer" || d.slots.length === teamSize)),
  ];
  const formations = form.gameType === "miniSoccer" ? FORMATIONS.miniSoccer.filter((f) => sizeOf(f.counts) === teamSize) : FORMATIONS.football;
  const sizeIsOdd = !!form.gameType && (form.gameType === "futsal" ? teamSize < FUTSAL_ON_FIELD : !TEAM_SIZES[form.gameType].includes(teamSize));
  const chosenOwn = ownFormations.find((d) => form.gameType && sameFormation(form.gameType, form.matchPositions, d.slots));
  function chooseOwn(id: string) {
    const chosen = ownFormations.find((d) => d.id === id);
    if (!chosen) return;
    setForm((f) => ({ ...f, matchPositions: positionsFromSlots(chosen.gameType, chosen.slots, f.matchPositions, original) }));
  }

  const roles = form.gameType ? ROLES[form.gameType] : [];
  // An older event keeps its position names until another formation is chosen
  const oldRoles = LEGACY_ROLES.filter((r) => !roles.some((x) => x.role === r.role) && form.matchPositions.some((p) => p.role === r.role));
  const roleTaken = (role: string) => form.matchPositions.some((p) => p.role === role);

  function toPosition(role: string | undefined, perTeam: number, others: MatchPosition[]): MatchPosition {
    return {
      id: role ? positionIdFor(role, others, original) : newPositionId(undefined, []),
      ...(role ? { role } : {}),
      name: roles.find((r) => r.role === role)?.name ?? "",
      perTeam,
      isGoalkeeper: role === "kiper",
    };
  }

  // Another role is another position, so it does not keep the id
  function changeRole(index: number, role: string) {
    setForm((f) => ({
      ...f,
      matchPositions: f.matchPositions.map((p, i) => (i === index ? toPosition(role || undefined, p.perTeam, f.matchPositions.filter((o) => o !== p)) : p)),
    }));
  }

  function addPosition() {
    const free = roles.find((r) => !roleTaken(r.role))?.role;
    setForm((f) => ({ ...f, matchPositions: [...f.matchPositions, toPosition(free, 1, f.matchPositions)] }));
  }

  // Only one position can be the goalkeeper
  function toggleGoalkeeper(index: number, checked: boolean) {
    setForm((f) => ({
      ...f,
      matchPositions: f.matchPositions.map((p, i) => ({ ...p, isGoalkeeper: checked ? i === index : p.role === "kiper" })),
    }));
  }

  // People whose choice is about to disappear
  const lostChoices = (event?.registrations ?? []).filter((r) => r.status !== "cancelled" &&
    parsePrefs(r.positionPrefs).some((id) => original.some((p) => p.id === id) && !form.matchPositions.some((p) => p.id === id))
  ).length;
  const goalkeeperId = goalkeeperPosition(form.matchPositions)?.id;
  const outfieldCount = form.matchPositions.filter((p) => p.id !== goalkeeperId).length;
  const ic = "w-full px-4 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input";
  const ownType = form.eventType !== SPARRING && form.eventType !== INTERNAL && !earlierTypes.includes(form.eventType) ? form.eventType : "";
  const typeOptions = [SPARRING, INTERNAL, ...earlierTypes, ...(!newType && ownType ? [ownType] : [])];

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <div className="flex items-center gap-1.5 mb-1"><label htmlFor="event-title" className="text-white text-sm">{t("eventTitle")}</label><InfoTip field="title" label={t("eventTitle")} /></div>
        <select id="event-title" value={newType ? "+" : form.eventType} className={ic}
          onChange={(e) => {
            const add = e.target.value === "+";
            setNewType(add);
            // Sparing nearly always has an opponent; the box can still be unticked
            setForm((f) => ({ ...f, eventType: add ? "" : e.target.value, hasOpponent: add ? f.hasOpponent : e.target.value === SPARRING }));
          }}>
          {typeOptions.map((type) => <option key={type} value={type}>{eventTypeName(type)}</option>)}
          <option value="+">+ {t("eventTypeAdd")}</option>
        </select>
        {newType && (
          <input value={form.eventType} onChange={(e) => setForm((f) => ({ ...f, eventType: e.target.value }))} maxLength={EVENT_TYPE_MAX}
            placeholder={t("eventTypePlaceholder")} aria-label={t("eventTypeAdd")} className={`${ic} mt-2`} required autoFocus />
        )}
      </div>
      <div>
        <div className="flex items-center gap-1.5">
          <label className="flex items-center gap-2 text-white text-sm cursor-pointer">
            <input type="checkbox" className="h-5 w-5" checked={form.hasOpponent} onChange={(e) => setForm((f) => ({ ...f, hasOpponent: e.target.checked }))} />
            {t("hasOpponent")}
          </label>
          <InfoTip field="opponent" label={t("hasOpponent")} />
        </div>
        {form.hasOpponent && (
          <input value={form.opponent} onChange={(e) => setForm((f) => ({ ...f, opponent: e.target.value }))} maxLength={60}
            placeholder={t("opponentLabel")} aria-label={t("opponentLabel")} className={`${ic} mt-2`} />
        )}
      </div>
      <div className="flex items-center gap-1.5"><label htmlFor="event-description" className="text-white text-sm">{t("descOptional")}</label><InfoTip field="description" label={t("descOptional")} /></div>
      <textarea id="event-description" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        placeholder={t("descOptional")} rows={2} className={ic} />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="col-span-2 sm:col-span-1">
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("eventDay")}</label><InfoTip field="date" label={t("eventDay")} /></div>
          <DateInput value={form.date} onChange={(date) => setForm((f) => ({ ...f, date }))}
            label={t("eventDay")} className={ic} />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("startTime")}</label><InfoTip field="startTime" label={t("startTime")} /></div>
          <TimeInput value={form.startTime} onChange={(startTime) => setForm((f) => ({ ...f, startTime }))}
            label={t("startTime")} className={ic} required />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("endTime")}</label><InfoTip field="endTime" label={t("endTime")} /></div>
          {/* Events made before end times existed can still be edited without one */}
          <TimeInput value={form.endTime} onChange={(endTime) => setForm((f) => ({ ...f, endTime }))}
            label={t("endTime")} className={ic} required={!event || !!event.endDate} />
        </div>
      </div>
      {form.startTime && form.endTime && form.endTime <= form.startTime && (
        <p className="text-yellow-400 text-xs">{t("endsNextDay")}</p>
      )}
      <div>
        <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("location")}</label><InfoTip field="location" label={t("location")} /></div>
        <input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
          placeholder="Lapangan ABC" className={ic} required />
      </div>
      <div>
        <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("surfaceLabel")}</label><InfoTip field="surface" label={t("surfaceLabel")} /></div>
        <select value={form.surface} aria-label={t("surfaceLabel")} onChange={(e) => setForm((f) => ({ ...f, surface: e.target.value }))} className={ic}>
          <option value="">{t("surfaceNone")}</option>
          {SURFACES.map((s) => <option key={s} value={s}>{t(`surface_${s}`)}</option>)}
        </select>
      </div>
      <div>
        <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("locationLinkLabel")}</label><InfoTip field="locationUrl" label={t("locationLinkLabel")} /></div>
        <input value={form.locationUrl} onChange={(e) => setForm((f) => ({ ...f, locationUrl: e.target.value }))}
          placeholder={t("locationLinkPlaceholder")} className={ic} />
      </div>
      <fieldset className="rounded-xl border border-gray-600 border-l-4 border-l-yellow-500 bg-gray-900/30 p-4">
        <legend className="px-2 text-sm font-semibold text-yellow-300">💳 {t("bankGroup")}</legend>
        {earlierBanks.length > 0 && (
          <label className="block mb-3 text-sm text-white">{t("bankSaved")}
            {/* Shows the matching account, or the placeholder once the fields are typed over */}
            <select value={earlierBanks.findIndex((b) => serializeBankAccount(b) === serializeBankAccount(form.bank))}
              onChange={(e) => { const chosen = earlierBanks[Number(e.target.value)]; if (chosen) setForm((f) => ({ ...f, bank: chosen })); }}
              className={`${ic} mt-1`}>
              <option value={-1}>{t("bankSavedPick")}</option>
              {earlierBanks.map((b, i) => <option key={i} value={i}>{[b.bankName, b.accountNumber, b.accountName && `a/n ${b.accountName}`].filter(Boolean).join(" · ")}</option>)}
            </select>
          </label>
        )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("bankName")}</label><InfoTip field="bankName" label={t("bankName")} /></div>
          <input value={form.bank.bankName} onChange={(e) => updateBank({ bankName: e.target.value })}
            placeholder="BCA" className={ic} required />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("bankAccount")}</label><InfoTip field="accountNumber" label={t("bankAccount")} /></div>
          <input value={form.bank.accountNumber} onChange={(e) => updateBank({ accountNumber: e.target.value.replace(/\D/g, "") })}
            placeholder="123456789" inputMode="numeric" className={ic} required />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("accountName")}</label><InfoTip field="accountName" label={t("accountName")} /></div>
          <input value={form.bank.accountName} onChange={(e) => updateBank({ accountName: e.target.value })}
            placeholder="John" className={ic} required />
        </div>
      </div>
      </fieldset>
      <div>
        <div className="flex items-center gap-1.5 mb-1"><label htmlFor="event-fee" className="text-white text-sm">{t("feeLabel")}</label><InfoTip field="fee" label={t("feeLabel")} /></div>
        <div className="flex items-center gap-2 sm:w-64">
          <span className="text-white font-medium">Rp</span>
          <input id="event-fee" value={form.fee === null ? "" : groupThousands(form.fee)} inputMode="numeric" placeholder="50.000"
            onChange={(e) => setForm((f) => ({ ...f, fee: feeDigits(e.target.value) }))} className={ic} />
        </div>
      </div>
      {!form.matchMode && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("maxPlayers")}</label><InfoTip field="maxPlayers" label={t("maxPlayers")} /></div>
          <input type="number" min={1} value={numberInputValue(form.maxPlayers)} onChange={(e) => setForm((f) => ({ ...f, maxPlayers: e.target.valueAsNumber }))}
            className={ic} required />
        </div>
        <div>
          <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("maxGoalkeepers")}</label><InfoTip field="maxGoalkeepers" label={t("maxGoalkeepers")} /></div>
          <input type="number" min={0} value={numberInputValue(form.maxGoalkeepers)} onChange={(e) => setForm((f) => ({ ...f, maxGoalkeepers: e.target.valueAsNumber }))}
            className={ic} required />
        </div>
      </div>
      )}

      {/* Match mode */}
      <div className="border border-gray-700 rounded-lg p-4 space-y-4">
        <div className="flex items-start gap-2">
        <label className="flex-1 flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={form.matchMode}
            onChange={(e) => setForm((f) => ({
              ...f,
              matchMode: e.target.checked,
              ...(e.target.checked && f.matchPositions.length === 0
                ? { gameType: "miniSoccer" as const, matchPositions: buildPositions("miniSoccer", DEFAULT_FORMATION.miniSoccer, []) }
                : {}),
            }))}
            className="mt-1" />
          <span>
            <span className="block text-white font-medium">{t("matchMode")}</span>
            <span className="block text-white text-sm">{t("matchModeHint")}</span>
          </span>
        </label>
        <InfoTip field="matchMode" label={t("matchMode")} />
        </div>

        {form.matchMode && (
          <>
            <div>
              <div className="flex items-center gap-1.5 mb-1"><span className="text-white text-sm">{t("gameTypeLabel")}</span><InfoTip field="gameType" label={t("gameTypeLabel")} /></div>
              <div className="grid grid-cols-3 gap-2">
                {GAME_TYPES.map((type) => (
                  <button key={type} type="button" aria-pressed={form.gameType === type}
                    onClick={() => form.gameType !== type && chooseFormation(type, DEFAULT_FORMATION[type])}
                    className={`px-2 py-2 rounded-lg border-2 text-sm font-medium text-white transition ${
                      form.gameType === type ? "border-green-500 bg-green-900/30" : "border-gray-600 bg-gray-700"
                    }`}>
                    {t(type)}
                  </button>
                ))}
              </div>
              {!form.gameType && <p className="text-yellow-400 text-xs mt-1">{t("gameTypeMissing")}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(form.gameType === "futsal" || form.gameType === "miniSoccer") && (
                <div>
                  <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm" htmlFor="teamSize">{t("teamSizeLabel")}</label><InfoTip field="teamSize" label={t("teamSizeLabel")} /></div>
                  <select id="teamSize" value={(form.gameType === "futsal" ? FUTSAL_SIZES : TEAM_SIZES.miniSoccer.map(String)).includes(String(teamSize)) ? String(teamSize) : ""}
                    onChange={(e) => form.gameType && chooseFormation(form.gameType, e.target.value)} className={ic}>
                    <option value="" disabled>{t("formationCustom")}</option>
                    {(form.gameType === "futsal" ? FUTSAL_SIZES : TEAM_SIZES.miniSoccer.map(String)).map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                  {form.gameType === "futsal" && <p className="text-white text-xs mt-1">{t("futsalOnCourt")}</p>}
                </div>
              )}
              {(form.gameType === "football" || form.gameType === "miniSoccer") && (
                <div>
                  <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm" htmlFor="formation">{t("formationLabel")}</label><InfoTip field="formation" label={t("formationLabel")} /></div>
                  <select id="formation" value={chosenOwn ? `own:${chosenOwn.id}` : matchFormation(form.gameType, form.matchPositions) ?? ""}
                    onChange={(e) => {
                      if (e.target.value.startsWith("own:")) chooseOwn(e.target.value.slice(4));
                      else if (form.gameType) chooseFormation(form.gameType, e.target.value);
                    }} className={ic}>
                    <option value="" disabled>{t("formationCustom")}</option>
                    {formations.map(({ id }) => <option key={id} value={id}>{id}</option>)}
                    {ownFormations.length > 0 && (
                      <optgroup label={t("formationsOwn")}>
                        {ownFormations.map((d) => <option key={d.id} value={`own:${d.id}`}>{d.name} ({d.slots.length})</option>)}
                      </optgroup>
                    )}
                  </select>
                </div>
              )}
              {form.gameType === "futsal" && (
                <div>
                  <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm" htmlFor="court">{t("formationLabel")}</label><InfoTip field="court" label={t("formationLabel")} /></div>
                  <select id="court" value={chosenOwn?.id ?? ""} className={ic}
                    onChange={(e) => (e.target.value ? chooseOwn(e.target.value) : setForm((f) => ({ ...f, matchPositions: f.matchPositions.map((p) => ({ ...p, spots: undefined })) })))}>
                    <option value="">{FUTSAL_FORMATIONS[0].id}</option>
                    {ownFormations.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
              )}
              <div>
                <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm" htmlFor="strategy">{t("strategyLabel")}</label><InfoTip field="strategy" label={t("strategyLabel")} /></div>
                <StrategySelect id="strategy" value={form.strategy} gameType={form.gameType} positions={form.matchPositions} onChange={(strategy) => setForm((f) => ({ ...f, strategy }))} className={ic} />
              </div>
              <div className="col-span-full mb-2">
                <button type="button" onClick={() => setWatching(true)} className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-medium">▶ {t("strategyWatch")}</button>
              </div>
              <div>
                <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("teamCount")}</label><InfoTip field="teamCount" label={t("teamCount")} /></div>
                <input type="number" min={1} value={numberInputValue(form.teamCount)}
                  onChange={(e) => setForm((f) => ({ ...f, teamCount: e.target.valueAsNumber }))}
                  className={ic} required />
              </div>
              {outfieldCount > 1 && <div>
                <div className="flex items-center gap-1.5 mb-1"><label className="text-white text-sm">{t("choiceModeLabel")}</label><InfoTip field="choiceMode" label={t("choiceModeLabel")} /></div>
                <select value={form.choiceMode}
                  onChange={(e) => setForm((f) => ({ ...f, choiceMode: e.target.value as ChoiceMode }))}
                  className={ic}>
                  <option value="rankAll">{t("choiceRankAll")}</option>
                  <option value="rankSome">{t("choiceRankSome")}</option>
                  <option value="single">{t("choiceSingle")}</option>
                </select>
              </div>}
            </div>

            <div>
              <div className="flex items-center gap-1.5 mb-2"><label className="text-white text-sm">{t("positionsPerTeam")}</label><InfoTip field="positions" label={t("positionsPerTeam")} /></div>
              <div className="space-y-2">
                {form.matchPositions.map((p, i) => (
                  <div key={p.id} className="flex gap-2 items-center">
                    <div className="flex-1 min-w-0 flex flex-col sm:flex-row gap-2">
                      {form.gameType && (
                        <select value={p.role ?? ""} onChange={(e) => changeRole(i, e.target.value)} aria-label={t("positionName")} className={ic}>
                          {[...roles, ...oldRoles].map((r) => (
                            <option key={r.role} value={r.role} disabled={r.role !== p.role && roleTaken(r.role)}>{r.name}</option>
                          ))}
                          <option value="">{t("positionOther")}</option>
                        </select>
                      )}
                      {(!form.gameType || !p.role) && (
                        <input value={p.name} onChange={(e) => updatePosition(i, { name: e.target.value })}
                          placeholder={t("positionName")} className={ic} required />
                      )}
                    </div>
                    <input type="number" min={1} value={numberInputValue(p.perTeam)} title={t("perTeam")}
                      onChange={(e) => updatePosition(i, { perTeam: e.target.valueAsNumber })}
                      className={`${ic} !w-24`} required />
                    {(!form.gameType || !p.role) && <label className="flex items-center gap-1 text-sm text-white whitespace-nowrap cursor-pointer">
                      <input type="checkbox" checked={goalkeeperPosition(form.matchPositions)?.id === p.id}
                        onChange={(e) => toggleGoalkeeper(i, e.target.checked)} />
                      🧤 {t("goalkeeper")}
                    </label>}
                    <button type="button"
                      onClick={() => setForm((f) => ({ ...f, matchPositions: f.matchPositions.filter((_, j) => j !== i) }))}
                      className="px-3 py-2 bg-red-700 hover:bg-red-600 text-white rounded-lg text-sm">✕</button>
                  </div>
                ))}
              </div>
              <button type="button"
                onClick={addPosition}
                className="mt-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm">{t("addPosition")}</button>
              {(!form.gameType || form.matchPositions.some((p) => !p.role)) && <p className="text-white text-xs mt-2">{t("goalkeeperFlagHint")}</p>}
              <p className="text-white text-sm mt-2">
                {t("totalSlotsLabel")}: <span className="text-white font-semibold">
                  {totalSlots(form.matchPositions, Number(form.teamCount) || 0)}
                </span> ({Number(form.teamCount) || 0} {t("teamLabel").toLowerCase()} × {form.matchPositions.reduce((n, p) => n + (Number(p.perTeam) || 0), 0)})
              </p>
            </div>
            {sizeIsOdd && form.gameType && <p className="text-yellow-400 text-sm">⚠️ {t("teamSizeOdd").replace("{game}", t(form.gameType)).replace("{n}", TEAM_SIZES[form.gameType].join(" / "))}</p>}
            {lostChoices > 0 && <p className="text-yellow-400 text-sm">⚠️ {lostChoices} {t("lostChoicesWarning")}</p>}
            <MatchGuide />
          </>
        )}
      </div>
      {watching && (
        <StrategyModal title={form.gameType ? `${t("formationLabel")} ${chosenOwn?.name ?? (form.gameType === "futsal" ? FUTSAL_FORMATIONS[0].id : matchFormation(form.gameType, form.matchPositions)) ?? t("formationCustom")}` : t("strategyLabel")} gameType={form.gameType} positions={form.matchPositions} strategy={form.strategy}
          onChange={(strategy) => setForm((f) => ({ ...f, strategy }))} onClose={() => setWatching(false)} />
      )}
      {error && <p className="p-3 rounded-lg bg-red-900/50 text-red-300 text-sm">{error}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={loading} className="px-6 py-2 admin-btn-primary rounded-lg transition disabled:opacity-50">
          {loading ? t("loading") : t("save")}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}
            className="px-6 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded-lg transition">{t("cancel")}</button>
        )}
      </div>
    </form>
  );
}
