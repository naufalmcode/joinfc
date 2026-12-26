"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { splitTeams, type MatchPosition } from "@/lib/team-split";

// Demo data: 2 teams × (1 GK, 1 DF, 1 FW). Players listed in paid order.
const DEMO_POSITIONS: MatchPosition[] = [
  { id: "gk", name: "Kiper / GK", perTeam: 1 },
  { id: "df", name: "Bek / DF", perTeam: 1 },
  { id: "fw", name: "Penyerang / FW", perTeam: 1 },
];
const DEMO_PLAYERS: { id: string; prefs: string[]; paid: boolean }[] = [
  { id: "Andi", prefs: ["fw", "df", "gk"], paid: true },
  { id: "Budi", prefs: ["fw", "gk", "df"], paid: true },
  { id: "Caca", prefs: ["fw", "df", "gk"], paid: true },
  { id: "Dodi", prefs: ["df", "fw", "gk"], paid: true },
  { id: "Eko", prefs: ["df", "gk", "fw"], paid: true },
  { id: "Fajar", prefs: ["fw", "df", "gk"], paid: true },
  { id: "Gilang", prefs: ["gk", "df", "fw"], paid: false },
];

// Small seeded RNG so the first render is the same on server and client
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const posName = (id: string) => DEMO_POSITIONS.find((p) => p.id === id)?.name ?? id;

/** Collapsible explainer with a live demo of the team split. */
export default function MatchGuide({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const { t } = useI18n();
  const run = (random: () => number) => splitTeams(DEMO_PLAYERS, DEMO_POSITIONS, 2, random);
  const [result, setResult] = useState(() => run(seeded(7)));

  return (
    <details open={defaultOpen} className="bg-gray-800/60 border border-gray-700 rounded-xl p-4 group">
      <summary className="cursor-pointer select-none font-semibold text-white">{t("guideTitle")}</summary>

      <ol className="list-decimal list-inside space-y-1 text-sm text-gray-300 mt-3">
        <li>{t("guideStep1")}</li>
        <li>{t("guideStep2")}</li>
        <li>{t("guideStep3")}</li>
        <li>{t("guideStep4")}</li>
        <li>{t("guideStep5")}</li>
      </ol>

      <p className="text-sm text-gray-400 mt-4 mb-2">{t("guideExample")}</p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm min-w-[520px]">
          <thead>
            <tr className="text-gray-400 text-left">
              <th className="py-1 pr-2">{t("paidOrder")}</th>
              <th className="py-1 pr-2">{t("name")}</th>
              <th className="py-1 pr-2">{t("prioritiesCol")}</th>
              <th className="py-1 pr-2">{t("resultCol")}</th>
              <th className="py-1">{t("teamLabel")}</th>
            </tr>
          </thead>
          <tbody>
            {DEMO_PLAYERS.map((p, i) => {
              const a = result.assignments.get(p.id);
              const rank = a ? p.prefs.indexOf(a.positionId) : -1;
              const highlight = p.id === "Caca" || p.id === "Eko";
              return (
                <tr key={p.id} className={`border-t border-gray-700 ${highlight ? "bg-yellow-900/20" : ""}`}>
                  <td className="py-1.5 pr-2 text-gray-400">
                    {p.paid ? `#${i + 1}` : <span className="text-yellow-400">{t("unpaid")}</span>}
                  </td>
                  <td className="py-1.5 pr-2 text-white">{p.id}</td>
                  <td className="py-1.5 pr-2 text-gray-300">
                    {p.prefs.map((id, n) => `${n + 1}. ${posName(id)}`).join("  ")}
                  </td>
                  <td className="py-1.5 pr-2">
                    {a ? (
                      <span className="text-green-400">
                        {posName(a.positionId)}{" "}
                        <span className="text-gray-400">
                          ({rank >= 0 ? `${t("choiceNth")}${rank + 1}` : t("outsideChoices")})
                        </span>
                      </span>
                    ) : (
                      <span className="text-yellow-400">{t("benchLabel")}</span>
                    )}
                  </td>
                  <td className="py-1.5 text-white">{a ? `${t("teamLabel")} ${a.teamNumber}` : "-"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-yellow-300/90 mt-3">{t("guideHighlight")}</p>
      <button
        type="button"
        onClick={() => setResult(run(Math.random))}
        className="mt-3 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm transition"
      >
        {t("guideTryShuffle")}
      </button>
    </details>
  );
}
