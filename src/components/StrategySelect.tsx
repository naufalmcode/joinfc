"use client";

import { useI18n } from "@/lib/i18n";
import type { MatchPosition } from "@/lib/team-split";
import { cleanStrategy, STRATEGIES, strategyName, suitedStrategies, type Strategy } from "@/lib/team-strategy";

/** All strategies, with those that suit the formation first. An empty value is the club's own. */
export default function StrategySelect({ id, value, positions, onChange, className }: {
  id?: string; value: string; positions: MatchPosition[]; onChange: (value: string) => void; className?: string;
}) {
  const { t, locale } = useI18n();
  const suited = suitedStrategies(positions);
  const others = STRATEGIES.filter((s) => s !== "joinfc" && !suited.includes(s));
  const option = (s: Strategy) => <option key={s} value={s}>{strategyName(s, locale)}</option>;
  return (
    <select id={id} aria-label={t("strategyLabel")} value={cleanStrategy(value) ?? ""} onChange={(e) => onChange(e.target.value)} className={className}>
      <option value="">{strategyName(null, locale)}</option>
      {suited.length > 0 && <optgroup label={`⭐ ${t("strategySuited")}`}>{suited.map(option)}</optgroup>}
      {others.length > 0 && <optgroup label={t("strategyOthers")}>{others.map(option)}</optgroup>}
    </select>
  );
}
