"use client";

import { useI18n } from "@/lib/i18n";
import { foeName } from "@/lib/event-type";
import { parseResult, sideNames } from "@/lib/match-result";
import { parseTeamInfo } from "@/lib/team-info";

/** Score and scorers, once the admin filled them in. */
export default function ResultCard({ result, opponent, eventType, teamInfo }: { result: string | null; opponent: string | null; eventType: string | null; teamInfo: string | null }) {
  const { t } = useI18n();
  const parsed = parseResult(result);
  if (!parsed) return null;
  const [left, right] = sideNames(foeName(eventType, opponent, t("opponentUnknown")), parseTeamInfo(teamInfo, 2), t("teamLabel"));

  return (
    <div className="bg-gray-700 rounded-lg p-3 mt-3 text-sm text-white">
      <p className="text-white">{t("resultTitle")}</p>
      {(parsed.home !== null || parsed.away !== null) && (
        <p className="text-white text-lg font-bold">{left} {parsed.home ?? "-"} : {parsed.away ?? "-"} {right}</p>
      )}
      {parsed.scorers.length > 0 && (
        <ul className="mt-1">
          {parsed.scorers.map((s, i) => <li key={i}>⚽ {s.name}{s.goals !== null && ` (${s.goals})`}</li>)}
        </ul>
      )}
    </div>
  );
}
