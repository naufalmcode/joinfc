"use client";

import AnimatedBoard from "@/components/AnimatedBoard";
import { useI18n } from "@/lib/i18n";
import { strategyTips } from "@/lib/strategy-guide";

/** The team's simple tactics, animated. Only render it in the browser. */
export default function StrategyGuide({ gameType }: { gameType: string | null }) {
  const { locale } = useI18n();
  return <AnimatedBoard chapters={strategyTips(gameType, locale)} />;
}
