"use client";

import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";
import type { EventReg } from "./types";

export type Move = { withId: string } | { teamNumber: number; positionId: string };

/** Swaps this player with another one, or moves them to an empty place. */
export default function PlaceSelect({ reg, others, positions, teamCount, teamName, onMove }: {
  reg: EventReg;
  /** Everyone else who is still coming. */
  others: EventReg[];
  positions: MatchPosition[];
  teamCount: number;
  teamName: (team: number) => string;
  onMove: (move: Move) => void;
}) {
  const { t } = useI18n();
  const place = (r: EventReg) => r.teamNumber === null ? t("noTeamYet")
    : `${teamName(r.teamNumber)} · ${positions.find((p) => p.id === r.assignedPosition)?.name ?? "-"}`;
  // Two players without a team have nothing to swap
  const swappable = others.filter((r) => reg.teamNumber !== null || r.teamNumber !== null);
  const empty = Array.from({ length: teamCount }, (_, i) => i + 1).flatMap((team) =>
    positions
      .filter((p) => !(reg.teamNumber === team && reg.assignedPosition === p.id)
        && others.filter((r) => r.teamNumber === team && r.assignedPosition === p.id).length < p.perTeam)
      .map((p) => ({ team, p }))
  );

  function choose(value: string) {
    if (value.startsWith("with:")) onMove({ withId: value.slice(5) });
    else {
      const [team, ...positionId] = value.split(":");
      onMove({ teamNumber: Number(team), positionId: positionId.join(":") });
    }
  }

  return (
    <select value="" onChange={(e) => choose(e.target.value)} aria-label={`${t("swapLabel")} ${reg.name}`}
      className="mt-1 block max-w-[200px] px-2 py-1 rounded text-xs bg-gray-700 text-white border border-gray-600 cursor-pointer">
      <option value="" disabled>⇄ {t("swapLabel")}</option>
      {swappable.length > 0 && (
        <optgroup label={t("swapWith")}>
          {swappable.map((r) => <option key={r.id} value={`with:${r.id}`}>{r.name} ({place(r)})</option>)}
        </optgroup>
      )}
      {empty.length > 0 && (
        <optgroup label={t("swapMove")}>
          {empty.map(({ team, p }) => <option key={`${team}:${p.id}`} value={`${team}:${p.id}`}>{teamName(team)} · {p.name}</option>)}
        </optgroup>
      )}
    </select>
  );
}
