"use client";

import AnimatedBoard from "@/components/AnimatedBoard";
import { useI18n } from "@/lib/i18n";
import { buildGuide, stepText, type SceneKey } from "@/lib/position-guide";
import type { MatchPosition } from "@/lib/team-split";

const TITLES = {
  area: "guideArea", defend: "guideDefend", attack: "guideAttack", cover: "guideCover", mistake: "guideMistake",
} as const satisfies Record<SceneKey, string>;

/** Animated board that shows the area and tasks of one position. Only render it in the browser. */
export default function PositionGuide({ positions, positionId, gameType, place }: {
  positions: MatchPosition[];
  positionId: string;
  gameType: string | null;
  /** Where in the formation the player stands. */
  place?: number;
}) {
  const { t, locale } = useI18n();
  const guide = buildGuide(positions, positionId, gameType, place);
  if (!guide) return null;

  const futsal = guide.role === "pemain";
  const shared = guide.zones.length > 1 && <p className="text-xs text-yellow-200 mt-1">{t("guideShared").replace("{n}", String(guide.zones.length))}</p>;
  return (
    <AnimatedBoard zones={guide.zones} labels={futsal ? [] : guide.labels} chapters={guide.scenes.map(({ key, steps }) => ({
      key, steps,
      title: key === "attack" && futsal ? t("guideRotate") : t(TITLES[key]),
      texts: steps.map((_, i) => stepText(guide, key, i, locale)),
      note: key === "area" && shared,
    }))} />
  );
}
