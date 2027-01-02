// Draws the pictures of an event's teams in the browser.
import { id as idLocale } from "date-fns/locale";
import { foeName } from "@/lib/event-type";
import { formatEventTime } from "@/lib/event-time";
import type { TranslationKey } from "@/lib/i18n/translations";
import { layoutTeam } from "@/lib/pitch-layout";
import { drawFormation, drawList, loadLogo } from "@/lib/team-canvas";
import { parseTeamInfo, type TeamInfo } from "@/lib/team-info";
import { draftTeams, eventLists } from "@/lib/team-lists";
import { pictureFile, type Picture } from "./PictureGrid";
import type { EventItem } from "./types";

type Translate = (key: TranslationKey) => string;

/** The teams with the names to show: "Tim 1" until the admin names them. */
export const namedTeams = (ev: EventItem, t: Translate): TeamInfo[] =>
  parseTeamInfo(ev.teamInfo, ev.teamCount).map((team, i) => ({ ...team, name: team.name.trim() || `${t("teamLabel")} ${i + 1}` }));

/**
 * One picture of each team's formation and one list of everybody with their team.
 * Before the teams are made they show a draft, marked as one; when no draft can
 * be made there is only a list of everybody registered.
 */
export async function teamPictures(ev: EventItem, teams: TeamInfo[], t: Translate): Promise<Picture[]> {
  const [logo] = await Promise.all([loadLogo(), document.fonts.ready]);
  const draft = draftTeams(ev);
  const shownEvent = draft ? { ...ev, registrations: draft } : ev;
  const lists = eventLists(shownEvent, teams, { player: t("player"), goalkeeper: t("goalkeeper") });
  // Part of every file name, so a draft is not mistaken for the line-up
  const mark = draft ? t("pictureDraft") : "";
  const subtitle = `${formatEventTime(ev.eventDate, ev.endDate, "EEEE, dd MMMM yyyy", idLocale)} · ${ev.location}`;
  const note = (label: TranslationKey, names: string[]) => (names.length > 0 ? `${t(label)}: ${names.join(", ")}` : null);
  const footer = [note("waitingListLabel", lists.waiting), note("noTeamYet", lists.unplaced)].filter(Boolean).join(" · ") || null;
  const foe = foeName(ev.eventType, ev.opponent, t("opponentUnknown"));
  const heading = `${mark || "LINE UP"} · ${foe ? `Join FC vs ${foe}` : ev.title}`;
  const list = (shown: Parameters<typeof drawList>[0]["teams"], waiting: string | null) =>
    drawList({ logo, title: heading, subtitle, teams: shown, waiting });

  if (!lists.split) {
    if (lists.registered.length === 0 && lists.waiting.length === 0) return [];
    return [{
      title: t("pictureList"),
      file: pictureFile(ev.title, t("pictureList"), mark),
      url: list([{ name: t("pictureList"), color: "#16a34a", rows: lists.registered }], footer),
    }];
  }

  return [
    ...lists.teams.map((team, i) => ({
      title: `${t("pictureFormation")} · ${team.name}`,
      file: pictureFile(ev.title, String(i + 1), team.name, mark),
      url: drawFormation({
        logo, title: heading, subtitle, team: team.name, color: team.color,
        spots: layoutTeam(lists.positions, team.members, ev.gameType).spots, emptyLabel: t("emptySpot"),
      }),
    })),
    { title: t("allPlayers"), file: pictureFile(ev.title, t("allPlayers"), mark), url: list(lists.teams, footer) },
  ];
}
