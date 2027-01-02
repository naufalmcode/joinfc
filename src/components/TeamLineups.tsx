"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { isGameType } from "@/lib/formations";
import { layoutTeam } from "@/lib/pitch-layout";
import type { Slot } from "@/lib/custom-formation";
import type { MatchPosition } from "@/lib/team-split";
import type { TeamInfo } from "@/lib/team-info";
import FormationPitch from "@/components/FormationPitch";
import type { TeamMember } from "@/components/TeamCards";

/** Each team on the pitch with the players' names, once the teams are made. */
export default function TeamLineups({ teams, members, positions, gameType, myTeam }: {
  teams: TeamInfo[];
  members: TeamMember[];
  positions: MatchPosition[];
  gameType: string | null;
  /** 1-based; the team shown first. */
  myTeam: number | null;
}) {
  const { t } = useI18n();
  const [shown, setShown] = useState(myTeam ?? 1);
  const team = teams[shown - 1] ?? teams[0];
  if (!team) return null;

  const own = members.filter((m) => m.teamNumber === shown).sort((a, b) => (a.turn ?? 0) - (b.turn ?? 0));
  const { spots } = layoutTeam(positions, own.map((m) => ({ ...m, captain: m.id === team.captain })), isGameType(gameType) ? gameType : "miniSoccer");
  const keeper = positions.find((p) => p.isGoalkeeper)?.name;
  const slots: Slot[] = spots.map((s) => ({
    x: s.x,
    y: s.y,
    ...(s.label === keeper ? { role: "kiper" } : {}),
    name: s.name ? `${s.captain ? "Ⓒ " : ""}${s.name}` : t("emptySpot"),
  }));

  return (
    <div className="mb-4">
      <h3 className="font-semibold mb-2">{t("lineupTitle")}</h3>
      {teams.length > 1 && (
        <div className="flex flex-wrap gap-2 mb-3">
          {teams.map((x, i) => (
            <button key={i} type="button" onClick={() => setShown(i + 1)} aria-pressed={shown === i + 1}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border-2 ${shown === i + 1 ? "border-green-500 bg-gray-700" : "border-transparent bg-gray-700/50"}`}>
              <span className="w-3 h-3 rounded-full border border-white/70 shrink-0" style={{ backgroundColor: x.color }} />
              {x.name || `${t("teamLabel")} ${i + 1}`}
            </button>
          ))}
        </div>
      )}
      <div className="max-w-xs mx-auto"><FormationPitch slots={slots} color={team.color} marks={spots.map((s) => s.label)} labels /></div>
    </div>
  );
}
