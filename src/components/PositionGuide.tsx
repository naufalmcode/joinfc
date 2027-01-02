"use client";

import AnimatedBoard from "@/components/AnimatedBoard";
import RoleGuide from "@/components/RoleGuide";
import { useMemo } from "react";
import { useI18n } from "@/lib/i18n";
import { positionFocus } from "@/lib/position-focus";
import { buildGuide, stepText, type SceneKey } from "@/lib/position-guide";
import { playerOf } from "@/lib/role-433";
import { isTactic433 } from "@/lib/tactic-433";
import type { MatchPosition } from "@/lib/team-split";
import { cleanStrategy } from "@/lib/team-strategy";

const TITLES = {
  area: "guideArea", defend: "guideDefend", attack: "guideAttack", cover: "guideCover", mistake: "guideMistake",
} as const satisfies Record<SceneKey, string>;

/** Animated board that shows the area and tasks of one position. Only render it in the browser. */
export default function PositionGuide({ positions, positionId, gameType, place, strategy = null }: {
  positions: MatchPosition[];
  positionId: string;
  gameType: string | null;
  /** Where in the formation the player stands. */
  place?: number;
  /** How the team plays, which changes the tasks. */
  strategy?: string | null;
}) {
  const { t, locale } = useI18n();
  const style = cleanStrategy(strategy);
  const guide = useMemo(() => buildGuide(positions, positionId, gameType, place, style), [positions, positionId, gameType, place, style]);
  // 4-3-3 (Defend) with the club's own tactics has its own guide for every position
  const me = isTactic433(gameType, positions, strategy) ? playerOf(positions, positionId, gameType, place) : undefined;
  if (me) return <RoleGuide key={me} me={me} />;
  if (!guide) return null;
  const focus = positionFocus(style, guide.role, guide.scenes[0].steps[0].me, locale);

  const shared = guide.zones.length > 1 && <p className="text-xs text-yellow-200 mt-1">{t("guideShared").replace("{n}", String(guide.zones.length))}</p>;
  return (
    <AnimatedBoard zones={guide.zones} labels={guide.labels} chapters={guide.scenes.map(({ key, steps }) => ({
      key, steps,
      title: t(TITLES[key]),
      texts: steps.map((_, i) => stepText(guide, key, i, locale)),
      duties: focus && (key === "attack" || key === "defend") ? steps.map(() => (key === "attack" ? focus.ours : focus.theirs)) : undefined,
      note: key === "area" && shared,
    }))} />
  );
}
