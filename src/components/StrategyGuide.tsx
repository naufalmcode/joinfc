"use client";

import AnimatedBoard from "@/components/AnimatedBoard";
import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";
import { cleanStrategy, strategyAbout, strategyChapters, strategyName } from "@/lib/team-strategy";

/** How the team plays, animated in its own formation. Only render it in the browser. */
export default function StrategyGuide({ gameType, positions, strategy, mine }: { gameType: string | null; positions: MatchPosition[]; strategy: string | null; /** The place of the player who watches. */ mine?: number }) {
  const { locale } = useI18n();
  const style = cleanStrategy(strategy);
  const { chapters, labels } = strategyChapters(positions, gameType, style, locale, mine);
  return (
    <>
      <p className="text-lg font-bold text-center">🧠 {strategyName(style, locale)}</p>
      <p className="mt-1 mb-4 text-sm text-center">{strategyAbout(style, locale)}</p>
      <AnimatedBoard key={`${style}-${labels.join()}`} chapters={chapters} labels={labels} />
    </>
  );
}
