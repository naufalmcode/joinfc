"use client";

import ConfirmModal from "@/components/ConfirmModal";
import { useState } from "react";
import { apiErrorText, useI18n } from "@/lib/i18n";
import MatchGuide from "@/components/MatchGuide";
import PrefsEditor from "./PrefsEditor";
import PlaceSelect from "./PlaceSelect";
import PaymentSelect, { type PaymentChoice } from "./PaymentSelect";
import AddPlayer from "./AddPlayer";
import TeamImages from "./TeamImages";
import TeamNumbers from "./TeamNumbers";
import { shirtNumbers } from "@/lib/shirt-numbers";
import { parseTeamInfo, TEAM_NAME_MAX, type TeamInfo } from "@/lib/team-info";
import { paidOrder } from "@/lib/formations";
import { checkGroups, goalkeeperPosition, parseMatchPositions, parsePrefs, teamsOutdated } from "@/lib/team-split";
import { formatStoredWib } from "@/lib/event-time";
import type { EventItem, EventReg } from "./types";

/** 1 → A, 2 → B, … */
const groupLetter = (group: number) => (group <= 26 ? String.fromCharCode(64 + group) : String(group));

/** Participants, same-team groups and teams of a match event. */
export default function MatchDetail({
  ev, splitting, splitMsg, onSplit, onPayment, onDelete, onChanged,
}: {
  ev: EventItem;
  splitting: boolean;
  splitMsg: { text: string; error?: boolean } | null;
  onSplit: (order: "ordered" | "random", captains: "none" | "draw" | string[]) => void;
  onPayment: (regId: string, choice: PaymentChoice) => void;
  onDelete: (regId: string) => void;
  onChanged: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [askCancel, setAskCancel] = useState(false);
  const [order, setOrder] = useState<"ordered" | "random">("ordered");
  const [captains, setCaptains] = useState<"none" | "draw" | "pick">("none");
  // Captains chosen by name, at most one per team
  const [captainPicks, setCaptainPicks] = useState<string[]>([]);
  const [groupError, setGroupError] = useState("");
  // Names and colours being edited; null when they are as saved. Captains are saved at once.
  const [draft, setDraft] = useState<TeamInfo[] | null>(null);
  const [savingTeams, setSavingTeams] = useState(false);
  const [teamsError, setTeamsError] = useState("");

  const positions = parseMatchPositions(ev.matchPositions);
  const goalkeeperId = goalkeeperPosition(positions)?.id;
  const posName = (id: string | null) => positions.find((p) => p.id === id)?.name ?? "-";
  // Cancelled ones stay listed at the bottom, but take no part in anything
  const regs = ev.registrations.filter((r) => r.status !== "cancelled");
  const cancelled = ev.registrations.filter((r) => r.status === "cancelled");
  const nameOf = (id: string) => regs.find((r) => r.id === id)?.name ?? "-";
  const ordered = paidOrder(regs);
  const leaders = captainPicks.flatMap((id) => regs.filter((r) => r.id === id));
  const hasTeams = regs.some((r) => r.teamNumber !== null);
  const waiting = ordered.filter((r) => r.status === "waiting");
  // Registered after the teams were made, while there was still room
  const withoutTeam = hasTeams ? ordered.filter((r) => r.teamNumber === null && r.status !== "waiting") : [];

  const groups = [...new Set(regs.flatMap((r) => r.groupNumber ?? []))].sort((a, b) => a - b)
    .map((number) => ({ number, members: regs.filter((r) => r.groupNumber === number) }))
    // One person left after a registration was deleted is no group any more
    .filter((g) => g.members.length > 1);
  const grouped = new Set(groups.flatMap((g) => g.members.map((r) => r.id)));
  const picked = selected.filter((id) => regs.some((r) => r.id === id) && !grouped.has(id));
  const issues = checkGroups(
    ordered.map((r) => ({ id: r.id, prefs: parsePrefs(r.positionPrefs), paid: r.paymentStatus === "paid", group: r.groupNumber })),
    positions,
    ev.teamCount
  );
  const blocked = issues.some((i) => i.kind === "tooBig" || i.kind === "dontFit");
  const groupsApart = groups.some((g) => new Set(g.members.flatMap((r) => r.teamNumber ?? [])).size > 1);

  const outdated = teamsOutdated(regs, positions, ev.teamCount);

  const [moveError, setMoveError] = useState("");

  /** Changes one registration and reloads; says what went wrong otherwise. */
  async function cancelSplit() {
    setAskCancel(false);
    setSaving(true);
    const res = await fetch(`/api/events/${ev.id}/split-teams`, { method: "DELETE" }).catch(() => null);
    if (res?.ok) await onChanged();
    else window.alert(t("saveFailed"));
    setSaving(false);
  }

  async function send(url: string, method: string, body: unknown): Promise<boolean> {
    setMoveError("");
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (data?.success) onChanged();
    else setMoveError(apiErrorText(t, data?.error, "swapInvalid"));
    return !!data?.success;
  }

  async function saveGroups(next: string[][]) {
    setSaving(true);
    setGroupError("");
    try {
      const res = await fetch(`/api/events/${ev.id}/groups`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        // A group that shrinks to one person is no group any more
        body: JSON.stringify({ groups: next.filter((g) => g.length > 1) }),
      });
      const data = await res.json();
      if (data.success) setSelected([]);
      else setGroupError(apiErrorText(t, data.error, "groupSaveFailed"));
      await onChanged();
    } catch {
      setGroupError(t("groupSaveFailed"));
    } finally {
      setSaving(false);
    }
  }

  const savedTeams = parseTeamInfo(ev.teamInfo, ev.teamCount);
  const teams = savedTeams.map((team, i) => ({
    ...team,
    name: draft?.[i]?.name ?? team.name,
    color: draft?.[i]?.color ?? team.color,
    // Someone who was removed or moved is no captain any more
    captain: regs.some((r) => r.id === team.captain && r.teamNumber === i + 1) ? team.captain : null,
  }));
  const teamName = (number: number) => teams[number - 1]?.name.trim() || `${t("teamLabel")} ${number}`;
  const shownTeams = teams.map((team, i) => ({ ...team, name: teamName(i + 1) }));

  function editTeam(index: number, patch: Partial<TeamInfo>) {
    setDraft(teams.map((team, i) => (i === index ? { ...team, ...patch } : team)));
  }

  async function saveTeams(teamInfo: TeamInfo[]): Promise<boolean> {
    setSavingTeams(true);
    setTeamsError("");
    try {
      const res = await fetch(`/api/events/${ev.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamInfo }),
      });
      const data = await res.json();
      if (!data.success) throw new Error();
      await onChanged();
      return true;
    } catch {
      setTeamsError(t("teamInfoSaveFailed"));
      return false;
    } finally {
      setSavingTeams(false);
    }
  }

  const memberIds = groups.map((g) => g.members.map((r) => r.id));

  const issueText = (issue: (typeof issues)[number]) => {
    const names = issue.playerIds.map(nameOf).join(", ");
    const group = issue.group ? `${t("groupLabel")} ${groupLetter(issue.group)}: ` : "";
    const text = {
      tooBig: t("groupTooBig"),
      dontFit: t("groupsDontFit"),
      extraGoalkeepers: `${t("groupExtraGoalkeepers")} (${names})`,
      onWaitingList: `${t("groupOnWaitingList")}: ${names}`,
    }[issue.kind];
    return group + text;
  };

  const member = (r: EventReg, numbers: Map<string, number>) => (
    <span key={r.id}>
      <span className="text-white">#{numbers.get(r.id)}</span> {r.name}
      {grouped.has(r.id) && <GroupBadge group={r.groupNumber!} label={t("groupLabel")} />}
    </span>
  );
  const list = (members: EventReg[], numbers: Map<string, number>) =>
    members.length === 0 ? "—" : [...members].sort((a, b) => numbers.get(a.id)! - numbers.get(b.id)!).flatMap((r, i) => (i === 0 ? [member(r, numbers)] : [", ", member(r, numbers)]));

  return (
    <div className="mt-4 border-t border-gray-700 pt-4 space-y-6">
      <div>
        <h4 className="text-white font-semibold mb-2">{t("participants")}</h4>
        <div className="mb-3"><AddPlayer ev={ev} onAdded={onChanged} /></div>
        {ev.registrations.length === 0 ? (
          <p className="text-white text-sm">{t("noRegistrations")}</p>
        ) : (
          <div className="overflow-x-auto -mx-6 px-6">
            {moveError && <p role="alert" className="text-red-400 text-sm mb-2">{moveError}</p>}
            <table className="w-full text-sm min-w-[800px] [&_th]:px-2 [&_td]:px-2 [&_th]:whitespace-nowrap">
              <thead>
                <tr className="text-white text-left">
                  <th className="py-1">{t("groupLabel")}</th>
                  <th className="py-1">#</th>
                  <th className="py-1">{t("name")}</th>
                  <th className="py-1">{t("phoneCol")}</th>
                  <th className="py-1">{t("prioritiesCol")}</th>
                  <th className="py-1">{t("paymentCol")}</th>
                  <th className="py-1">{t("resultCol")}</th>
                  <th className="py-1">{t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {[...regs, ...cancelled].map((r, i) => {
                  const gone = r.status === "cancelled";
                  const prefs = parsePrefs(r.positionPrefs);
                  const rank = r.assignedPosition ? prefs.indexOf(r.assignedPosition) : -1;
                  return (
                    <tr key={r.id} className={`border-t border-gray-700 align-top ${gone ? "text-gray-500" : "text-white"}`}>
                      <td className="py-1.5">
                        {gone ? null : grouped.has(r.id) ? <GroupBadge group={r.groupNumber!} label={t("groupLabel")} /> : (
                          <input type="checkbox" checked={selected.includes(r.id)} aria-label={`${t("groupPick")} ${r.name}`}
                            onChange={(e) => setSelected((cur) => (e.target.checked ? [...cur, r.id] : cur.filter((id) => id !== r.id)))}
                            className="w-4 h-4 cursor-pointer" />
                        )}
                      </td>
                      <td className="py-1.5">{i + 1}</td>
                      <td className="py-1.5">{r.name}{r.invitedBy && <span className="block text-[11px] text-white">{t("invitedByShort")}: {r.invitedBy}</span>}</td>
                      <td className="py-1.5">{r.phone || "-"}</td>
                      <td className="py-1.5 text-xs">
                        {gone ? prefs.map(posName).join(", ") || "-" : (
                          <PrefsEditor name={r.name} positions={positions} goalkeeperId={goalkeeperId} prefs={prefs}
                            mode={(ev.choiceMode as "single" | "rankSome" | "rankAll") || "rankAll"}
                            onSave={(next) => send(`/api/events/registrations/${r.id}`, "PATCH", { positionPrefs: next })} />
                        )}
                      </td>
                      <td className="py-1.5">
                        <PaymentSelect status={r.status} paymentStatus={r.paymentStatus} onChange={(choice) => onPayment(r.id, choice)} />
                        {r.paidAt && <div className="text-[10px] text-white mt-0.5">{formatStoredWib(r.paidAt, "yyyy/MM/dd HH:mm")}</div>}
                      </td>
                      <td className="py-1.5 text-xs">
                        {r.teamNumber !== null ? (
                          <>
                            {teamName(r.teamNumber)} · {posName(r.assignedPosition)}
                            {rank < 0 && <span className="text-yellow-400"> ({t("outsideChoices")})</span>}
                          </>
                        ) : gone ? <span className="text-red-400">{t("payCancel")}</span>
                          : r.status === "waiting" ? <span className="text-yellow-400">{t("waitingListLabel")}</span>
                          : hasTeams ? <span className="text-yellow-400">{t("noTeamYet")}</span> : "-"}
                        {hasTeams && !gone && (
                          <PlaceSelect reg={r} others={regs.filter((o) => o.id !== r.id)} positions={positions} teamCount={ev.teamCount} teamName={teamName}
                            onMove={(move) => send(`/api/events/${ev.id}/swap`, "POST", { id: r.id, ...move })} />
                        )}
                      </td>
                      <td className="py-1.5">
                        <button onClick={() => onDelete(r.id)}
                          className="px-2 py-0.5 bg-red-700 hover:bg-red-600 text-white rounded text-xs transition">{t("delete")}</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {regs.length > 1 && (
        <div>
          <h4 className="text-white font-semibold">{t("groupsTitle")}</h4>
          <p className="text-white text-sm mb-3">{t("groupsHint")}</p>
          {picked.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <button type="button" disabled={saving || picked.length < 2} onClick={() => saveGroups([...memberIds, picked])}
                className="px-3 py-1.5 admin-btn-primary rounded-lg text-sm font-medium disabled:opacity-50">
                {t("groupCreate")} ({picked.length})
              </button>
              {groups.map((g, i) => (
                <button key={g.number} type="button" disabled={saving}
                  onClick={() => saveGroups(memberIds.map((ids, j) => (i === j ? [...ids, ...picked] : ids)))}
                  className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm disabled:opacity-50">
                  {t("groupAddTo")} {groupLetter(g.number)}
                </button>
              ))}
            </div>
          )}
          <ul className="space-y-2">
            {groups.map((g, i) => (
              <li key={g.number} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-white font-medium">{t("groupLabel")} {groupLetter(g.number)} ({g.members.length}):</span>
                {g.members.map((r) => (
                  <span key={r.id} className="inline-flex items-center gap-1 bg-gray-700 text-white rounded px-2 py-0.5">
                    {r.name}
                    <button type="button" disabled={saving} aria-label={`${t("groupRemove")} ${r.name}`} title={t("groupRemove")}
                      onClick={() => saveGroups(memberIds.map((ids) => ids.filter((id) => id !== r.id)))}
                      className="text-white hover:text-white px-1">✕</button>
                  </span>
                ))}
                <button type="button" disabled={saving} onClick={() => saveGroups(memberIds.filter((_, j) => j !== i))}
                  className="text-white hover:text-white underline text-xs">{t("groupDisband")}</button>
              </li>
            ))}
          </ul>
          {groupError && <p className="text-red-400 text-sm mt-2">{groupError}</p>}
        </div>
      )}

      <div>
        {(issues.length > 0 || groupsApart || outdated) && (
          <ul className="mb-3 space-y-1 text-sm">
            {issues.map((issue) => (
              <li key={`${issue.kind}${issue.group ?? ""}`}
                className={issue.kind === "tooBig" || issue.kind === "dontFit" ? "text-red-400" : "text-yellow-300"}>
                ⚠️ {issueText(issue)}
              </li>
            ))}
            {outdated && <li className="text-yellow-300">⚠️ {t("teamsOutdated")}</li>}
            {groupsApart && <li className="text-yellow-300">⚠️ {t("groupsNeedReshuffle")}</li>}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-3 mb-3">
          {ev.teamCount > 1 && (
            <label className="flex items-center gap-2 text-sm text-white">
              {t("fillOrderLabel")}
              <select value={order} onChange={(e) => setOrder(e.target.value === "random" ? "random" : "ordered")}
                className="px-2 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input">
                <option value="ordered">{t("fillOrdered")}</option>
                <option value="random">{t("fillRandom")}</option>
              </select>
            </label>
          )}
          <select value={captains} aria-label={t("captain")} onChange={(e) => setCaptains(e.target.value as "none" | "draw" | "pick")}
            className="px-2 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input">
            <option value="none">{t("captainNone")}</option>
            <option value="pick">{t("captainPick")}</option>
            <option value="draw">{t("captainDraw")}</option>
          </select>
          {captains === "pick" && (
            <div className="w-full space-y-2">
              <p className="text-sm font-medium text-white">{t("captainPickCount").replace("{n}", String(leaders.length)).replace("{max}", String(ev.teamCount))}</p>
              <p className="text-xs text-white">{t("captainPickHint")}</p>
              {leaders.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {leaders.map((r) => (
                    <button key={r.id} type="button" onClick={() => setCaptainPicks(captainPicks.filter((id) => id !== r.id))} aria-label={`${t("delete")} ${r.name}`}
                      className="flex max-w-full items-center gap-2 rounded-full bg-yellow-400 px-3 py-1.5 text-sm font-medium text-gray-900 hover:bg-yellow-300">
                      <span className="truncate">Ⓒ {r.name}</span><span aria-hidden="true">✕</span>
                    </button>
                  ))}
                </div>
              )}
              {leaders.length < ev.teamCount && (
                <select value="" aria-label={t("chooseCaptain")} onChange={(e) => setCaptainPicks([...leaders.map((r) => r.id), e.target.value])}
                  className="w-full max-w-xs px-2 py-2 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input">
                  <option value="" disabled>+ {t("chooseCaptain")}</option>
                  {ordered.filter((r) => !leaders.includes(r)).map((r) => {
                    // Who asked for one team cannot lead two
                    const mate = r.groupNumber === null ? undefined : leaders.find((p) => p.groupNumber === r.groupNumber);
                    return <option key={r.id} value={r.id} disabled={!!mate}>{r.name}{mate ? ` (${t("captainSameTeam").replace("{name}", mate.name)})` : ""}</option>;
                  })}
                </select>
              )}
            </div>
          )}
          <button onClick={() => onSplit(order, captains === "pick" ? leaders.map((r) => r.id) : captains)} disabled={splitting || saving || blocked || regs.length === 0}
            className="px-4 py-2 admin-btn-primary rounded-lg text-sm font-medium disabled:opacity-50">
            {splitting ? t("loading") : hasTeams ? t("reshuffleTeams") : t("splitTeams")}
          </button>
          {hasTeams && (
            <button type="button" onClick={() => setAskCancel(true)} disabled={splitting || saving}
              className="px-4 py-2 bg-red-700 hover:bg-red-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">
              {t("cancelSplit")}
            </button>
          )}
          <ConfirmModal open={askCancel} title={t("cancelSplit")} message={t("cancelSplitConfirm")} confirmText={t("cancelSplit")} cancelText={t("keepTeams")}
            onConfirm={cancelSplit} onCancel={() => setAskCancel(false)} />
          {splitMsg && (
            <span className={`text-sm ${splitMsg.error ? "text-red-400" : "text-yellow-300"}`}>{splitMsg.text}</span>
          )}
        </div>

        {ev.teamCount > 1 && (
          <div className="mb-4">
            <h4 className="text-white font-semibold">{t("teamInfoTitle")}</h4>
            <p className="text-white text-sm mb-2">{t("teamInfoHint")}</p>
            <div className="space-y-2 max-w-md">
              {teams.map((team, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-5 shrink-0 text-right text-sm text-white">{i + 1}.</span>
                  <label className="relative w-9 h-9 shrink-0 rounded-full border-2 border-white/80 cursor-pointer" style={{ backgroundColor: team.color }}
                    title={t("teamColor")}>
                    <input type="color" value={team.color} onChange={(e) => editTeam(i, { color: e.target.value })}
                      aria-label={`${t("teamColor")} ${i + 1}`} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                  </label>
                  <input value={team.name} onChange={(e) => editTeam(i, { name: e.target.value })} maxLength={TEAM_NAME_MAX}
                    placeholder={`${t("teamLabel")} ${i + 1}`} aria-label={`${t("teamNameLabel")} ${i + 1}`}
                    className="w-full px-3 py-1.5 bg-gray-700 text-white rounded-lg border border-gray-600 admin-input text-sm" />
                </div>
              ))}
            </div>
            {draft && (
              <button type="button" onClick={async () => { if (await saveTeams(teams)) setDraft(null); }} disabled={savingTeams}
                className="mt-2 px-3 py-1.5 admin-btn-primary rounded-lg text-sm font-medium disabled:opacity-50">
                {savingTeams ? t("loading") : t("save")}
              </button>
            )}
          </div>
        )}
        {teamsError && <p role="alert" className="text-red-400 text-sm mb-3">{teamsError}</p>}

        {!hasTeams ? (
          <p className="text-white text-sm">{t("notSplitYet")}</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: ev.teamCount }, (_, i) => i + 1).map((team) => {
              const inTeam = ordered.filter((r) => r.teamNumber === team);
              const numbers = shirtNumbers(positions, inTeam, teams[team - 1].numbers);
              const at = (id: string) => inTeam.filter((r) => r.assignedPosition === id);
              const rows: [string, EventReg[]][] = positions.map((p) => [p.name, at(p.id)]);
              // Teams made before the positions were changed
              const unknown = inTeam.filter((r) => !positions.some((p) => p.id === r.assignedPosition));
              if (unknown.length > 0) rows.push(["?", unknown]);
              return (
                <div key={team} className="bg-gray-700/60 rounded-lg p-3">
                  <h5 className="text-white font-semibold mb-2 flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border border-white/70 shrink-0" style={{ backgroundColor: teams[team - 1].color }} />
                    <span>{teamName(team)} ({inTeam.length})</span>
                  </h5>
                  <label className="flex items-center gap-2 text-sm mb-2">
                    <span className="text-yellow-300 shrink-0">Ⓒ {t("captain")}</span>
                    <select value={teams[team - 1].captain ?? ""} disabled={savingTeams || inTeam.length === 0}
                      onChange={(e) => saveTeams(savedTeams.map((s, i) => (i === team - 1 ? { ...s, captain: e.target.value } : s)))}
                      className="min-w-0 flex-1 px-2 py-1 bg-gray-700 text-white rounded border border-gray-600 admin-input disabled:opacity-50">
                      <option value="">{t("noCaptain")}</option>
                      {inTeam.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                  </label>
                  {rows.map(([label, members], i) => (
                    <div key={i} className="text-sm mb-1">
                      <span className="text-white">{label}:</span>{" "}
                      <span className="text-white">{list(members, numbers)}</span>
                    </div>
                  ))}
                  <TeamNumbers members={inTeam} numbers={numbers} custom={teams[team - 1].numbers ?? {}} disabled={savingTeams}
                    onSave={(next) => saveTeams(savedTeams.map((s, i) => (i === team - 1 ? { ...s, numbers: next } : s)))} />
                </div>
              );
            })}
          </div>
        )}
        {waiting.length > 0 && (
          <p className="text-sm text-yellow-300 mt-3">{t("waitingListLabel")}: {waiting.map((r) => r.name).join(", ")}</p>
        )}
        {withoutTeam.length > 0 && (
          <p className="text-sm text-yellow-300 mt-3">{t("noTeamYet")}: {withoutTeam.map((r) => r.name).join(", ")}. {t("reshuffleToInclude")}</p>
        )}
      </div>

      {/* A new key drops pictures that no longer match */}
      {hasTeams && <TeamImages key={JSON.stringify([shownTeams, ev])} ev={ev} teams={shownTeams} />}

      <MatchGuide />
    </div>
  );
}

function GroupBadge({ group, label }: { group: number; label: string }) {
  const letter = groupLetter(group);
  return (
    <span title={`${label} ${letter}`} className="ml-1 px-1.5 rounded bg-purple-800 text-purple-200 text-xs font-semibold">{letter}</span>
  );
}
