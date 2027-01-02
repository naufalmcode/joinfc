"use client";

import { useI18n } from "@/lib/i18n";
import { shirtNumbers } from "@/lib/shirt-numbers";
import type { TeamInfo } from "@/lib/team-info";
import type { MatchPosition } from "@/lib/team-split";

export interface TeamMember {
  id: string;
  name: string;
  isMe: boolean;
  teamNumber: number | null;
  assignedPosition: string | null;
  /** Futsal: when they come on; null for those who start. */
  turn: number | null;
}

/** All teams, as players see them. */
export default function TeamCards({ teams, members, positions }: { teams: TeamInfo[]; members: TeamMember[]; positions: MatchPosition[] }) {
  const { t } = useI18n();
  const order = (m: TeamMember) => {
    const i = positions.findIndex((p) => p.id === m.assignedPosition);
    return (i < 0 ? positions.length : i) * 100 + (m.turn ?? 0);
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {teams.map((team, i) => {
        const own = members.filter((m) => m.teamNumber === i + 1);
        const numbers = shirtNumbers(positions, own, team.numbers);
        const inTeam = own.sort((a, b) => order(a) - order(b) || numbers.get(a.id)! - numbers.get(b.id)!);
        return (
          <div key={i} className="bg-gray-700/60 rounded-lg p-3">
            <h3 className="font-semibold mb-2 flex items-center gap-2">
              <span className="w-4 h-4 rounded-full border border-white/70 shrink-0" style={{ backgroundColor: team.color }} />
              <span className="min-w-0 break-words">{team.name || `${t("teamLabel")} ${i + 1}`}</span>
            </h3>
            <ul className="space-y-1 text-sm">
              {inTeam.map((m) => (
                <li key={m.id} className={`flex justify-between gap-3 rounded px-2 py-1 ${m.isMe ? "bg-green-900/60 font-semibold" : ""}`}>
                  <span className="min-w-0 break-words text-gray-100">
                    <span className="inline-block w-7 text-gray-400">{numbers.get(m.id)}</span>
                    {m.name}
                    {m.id === team.captain && <span title={t("captain")} className="ml-1 px-1.5 rounded-full bg-yellow-400 text-gray-900 text-xs font-bold">C</span>}
                  </span>
                  <span className="shrink-0 text-gray-400">
                    {m.turn ? `${t("turnLabel")} ${m.turn}` : positions.find((p) => p.id === m.assignedPosition)?.name ?? "-"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}
