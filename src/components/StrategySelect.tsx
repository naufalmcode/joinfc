"use client";

import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";
import { cleanStrategy, strategiesFor, strategyName, suitedStrategies, type Strategy } from "@/lib/team-strategy";

/** All strategies, with those that suit the formation first. An empty value is the club's own. */
export default function StrategySelect({ id, value, gameType, positions, onChange, className }: {
  id?: string; value: string; gameType: string | null; positions: MatchPosition[]; onChange: (value: string) => void; className?: string;
}) {
  const { t, locale } = useI18n();
  const suited = suitedStrategies(positions, gameType);
  const others = strategiesFor(gameType).filter((s) => s !== "joinfc" && !suited.includes(s));
  // An older event may have one that is no longer offered for what it plays
  const chosen = cleanStrategy(value);
  if (chosen && !suited.includes(chosen) && !others.includes(chosen)) others.push(chosen);
  const option = (s: Strategy) => <option key={s} value={s}>{strategyName(s, locale)}</option>;
  return (
    <select id={id} aria-label={t("strategyLabel")} value={chosen ?? ""} onChange={(e) => onChange(e.target.value)} className={className}>
      <option value="">{strategyName(null, locale)}</option>
      {suited.length > 0 && <optgroup label={`⭐ ${t("strategySuited")}`}>{suited.map(option)}</optgroup>}
      {others.length > 0 && <optgroup label={t("strategyOthers")}>{others.map(option)}</optgroup>}
    </select>
  );
}
