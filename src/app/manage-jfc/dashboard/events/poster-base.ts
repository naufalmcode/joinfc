// What every poster of an event starts with, used by the poster maker and the ready-made package.
import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";
import { eventTypeName } from "@/lib/event-type";
import { toWib } from "@/lib/event-time";
import type { TranslationKey } from "@/lib/i18n/translations";
import { makeCutout, toCanvas } from "@/lib/logo-image";
import { loadImage } from "@/lib/read-image";
import { DEFAULT_CUTOUT } from "@/lib/remove-background";
import { sideNames } from "@/lib/match-result";
import { parseTeamInfo } from "@/lib/team-info";
import { MAX_SPONSORS, type SponsorRow } from "./PosterSponsors";
import type { EventItem } from "./types";

export interface SavedLogo { id: string; name: string; image: string; kind: string }

/** The heading, date line and the two sides. */
export function posterWords(ev: EventItem, kind: string, opponent: string, t: (key: TranslationKey) => string) {
  const sparring = kind === "sparring" || !!ev.opponent;
  return {
    sparring,
    title: `${eventTypeName(kind)} Match`.toUpperCase(),
    subtitle: `${format(toWib(ev.eventDate), "dd MMMM yyyy", { locale: idLocale })} · ${ev.location}`,
    sides: sideNames(sparring ? opponent.trim() || t("opponentUnknown") : null, parseTeamInfo(ev.teamInfo, ev.teamCount), t("teamLabel"), ev.matchMode ? ev.teamCount : 1),
  };
}

/** The logos from the Logo menu: Join FC's own to choose from, and the sponsors ready to place. */
export async function savedLogos(): Promise<{ library: SavedLogo[]; sponsors: SponsorRow[] }> {
  const d = await (await fetch("/api/logos")).json();
  if (!d.success) return { library: [], sponsors: [] };
  const saved: SavedLogo[] = d.data;
  const sponsors = await Promise.all(saved.filter((l) => l.kind === "sponsor").slice(0, MAX_SPONSORS)
    .map(async (l, i) => {
      const logo = await loadImage(l.image);
      const cut = logo ? makeCutout(toCanvas(logo), { ...DEFAULT_CUTOUT, auto: false }) : undefined;
      return { id: i + 1, name: l.name, logo, cut };
    }));
  return { library: saved.filter((l) => l.kind !== "sponsor"), sponsors };
}
