"use client";

import { useMemo } from "react";
import AnimatedBoard from "@/components/AnimatedBoard";
import TacticBoard from "@/components/TacticBoard";
import { formationLabel } from "@/lib/custom-formation";
import { useI18n } from "@/lib/i18n";
import { layoutTeam } from "@/lib/pitch-layout";
import { isTactic433, tacticId } from "@/lib/tactic-433";
import type { MatchPosition } from "@/lib/team-split";
import { cleanStrategy, strategyChapters, strategyName } from "@/lib/team-strategy";

/** How the team plays, animated in its own formation. Only render it in the browser. */
export default function StrategyGuide({ gameType, positions, strategy, mine, heading = true, tools = false }: { gameType: string | null; positions: MatchPosition[]; strategy: string | null; /** The place of the player who watches. */ mine?: number; /** Off where the formation is named already. */ heading?: boolean; /** Speed, layers and the list of steps: for the admin. */ tools?: boolean }) {
  const { locale } = useI18n();
  const style = cleanStrategy(strategy);
  const { chapters, labels } = useMemo(() => strategyChapters(positions, gameType, style, locale, mine), [positions, gameType, style, locale, mine]);
  return (
    <>
      {heading && (
        <div className="mb-4 text-center">
          <p className="text-xl font-bold text-blue-300">{strategyName(null, locale)}</p>
          <p className="mt-1 text-base font-semibold text-white">{formationLabel(gameType, positions)}</p>
        </div>
      )}
      {/* The club's own tactics in 4-3-3 (Defend) have their own film and controls */}
      {isTactic433(gameType, positions, strategy)
        ? <TacticBoard tools={tools} mine={mine !== undefined && mine >= 0 ? tacticId(layoutTeam(positions, [], gameType).spots, mine) : undefined} />
        : <AnimatedBoard key={`${style}-${labels.join()}`} chapters={chapters} labels={labels} />}
    </>
  );
}
