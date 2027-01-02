"use client";

import { useMemo } from "react";
import AnimatedBoard from "@/components/AnimatedBoard";
import { formationLabel } from "@/lib/custom-formation";
import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";
import { cleanStrategy, strategyChapters, strategyName } from "@/lib/team-strategy";

/** How the team plays, animated in its own formation. Only render it in the browser. */
export default function StrategyGuide({ gameType, positions, strategy, mine, heading = true }: { gameType: string | null; positions: MatchPosition[]; strategy: string | null; /** The place of the player who watches. */ mine?: number; /** Off where the formation and the strategy are named already. */ heading?: boolean }) {
  const { t, locale } = useI18n();
  const style = cleanStrategy(strategy);
  const { chapters, labels } = useMemo(() => strategyChapters(positions, gameType, style, locale, mine), [positions, gameType, style, locale, mine]);
  return (
    <>
      {heading && (
        <div className="mb-4 text-center">
          <p className="text-xl font-bold text-blue-300">{strategyName(null, locale)}</p>
          <p className="mt-1 text-base font-semibold text-white">{formationLabel(gameType, positions)}</p>
          <p className="text-base font-semibold text-white">{t("playStyle")}: {strategyName(style, locale)}</p>
        </div>
      )}
      <AnimatedBoard key={`${style}-${labels.join()}`} chapters={chapters} labels={labels} />
    </>
  );
}
