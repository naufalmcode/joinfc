"use client";

import LoadingBar from "@/components/LoadingBar";
import { readableOnDark } from "@/lib/readable-color";
import { useRefreshOnReturn } from "@/lib/use-refresh-on-return";
import { cleanLocationUrl } from "@/lib/location-url";
import ResultCard from "@/components/ResultCard";
import { formatRupiah } from "@/lib/rupiah";
import { useCallback, useEffect, useRef, useState, use } from "react";
import { slowScrollTo } from "@/lib/slow-scroll";
import { eventTimeLines } from "@/lib/event-time";
import { id as idLocale } from "date-fns/locale";
import { enUS } from "date-fns/locale";
import Link from "next/link";
import { apiErrorText, useI18n } from "@/lib/i18n";
import MatchGuide from "@/components/MatchGuide";
import FormationPitch from "@/components/FormationPitch";
import { slotsFromPositions } from "@/lib/custom-formation";
import RulesPopup from "@/components/RulesPopup";
import PositionGuide from "@/components/PositionGuide";
import StrategyGuide from "@/components/StrategyGuide";
import PositionGuideModal from "@/components/PositionGuideModal";
import TeamCards, { type TeamMember } from "@/components/TeamCards";
import TeamLineups from "@/components/TeamLineups";
import { parseTeamInfo } from "@/lib/team-info";
import { cleanSurface } from "@/lib/surface";
import { layoutTeam } from "@/lib/pitch-layout";
import PriorityPopup from "@/components/PriorityPopup";
import { eventTypeName, eventTypeOf, matchup } from "@/lib/event-type";
import { phoneInput } from "@/lib/player-rules";
import BankAccountInfo from "@/components/BankAccountInfo";
import { isGameType } from "@/lib/formations";
import { goalkeeperPosition, parseMatchPositions, type ChoiceMode } from "@/lib/team-split";

interface EventReg extends TeamMember {
  position: string;
  status: string;
}

interface EventDetail {
  id: string;
  title: string;
  description: string | null;
  location: string;
  locationUrl: string | null;
  eventDate: string;
  endDate: string | null;
  bankAccount: string;
  fee: number | null;
  opponent: string | null;
  eventType: string | null;
  result: string | null;
  maxPlayers: number;
  maxGoalkeepers: number;
  status: string;
  gameType: string | null;
  surface: string | null;
  strategy: string | null;
  teamInfo: string | null;
  matchMode: boolean;
  teamCount: number;
  matchPositions: string;
  choiceMode: string;
  registrations: EventReg[];
}

export default function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t, locale } = useI18n();
  const dateLocale = locale === "id" ? idLocale : enUS;

  const [event, setEvent] = useState<EventDetail | null>(null);
  const [settings, setSettings] = useState<{ primaryColor: string; accentColor: string } | null>(null);
  const [form, setForm] = useState({ position: "player" });
  const [prefs, setPrefs] = useState<string[]>([]);
  // Match mode: goalkeeper or player is chosen first, before any ranking
  const [role, setRole] = useState<"player" | "goalkeeper" | null>(null);
  const [ranking, setRanking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [invitedBy, setInvitedBy] = useState("");
  // Position whose guide is open
  const [guideFor, setGuideFor] = useState<string | null>(null);
  const closeGuide = useCallback(() => setGuideFor(null), []);
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  // Right after registering, the page glides down to the rules
  const [justRegistered, setJustRegistered] = useState(false);
  const rules = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!justRegistered || !rules.current) return;
    // The form is gone, so first show that it worked
    status.current?.scrollIntoView({ block: "center", behavior: "instant" });
    return slowScrollTo(rules.current);
  }, [justRegistered]);

  function loadEvent() {
    return fetch(`/api/events/${id}?view=player`).then((r) => r.json()).then((data) => {
      if (data.data) setEvent(data.data);
    });
  }

  useRefreshOnReturn(loadEvent);

  useEffect(() => {
    loadEvent();
    fetch("/api/players/me").then((r) => r.json()).then((d) => {
      if (d.data) setNickname(d.data.nickname);
    });
    fetch("/api/settings").then((r) => r.json()).then((d) => {
      if (d.data) setSettings({ primaryColor: d.data.primaryColor, accentColor: d.data.accentColor });
    });
  }, [id]);

  const primary = settings?.primaryColor || "#16a34a";
  const accent = settings?.accentColor || "#fbbf24";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/events/${id}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, phone, invitedBy, positionPrefs: prefs }),
      });
      const data = await res.json();

      if (data.success) {
        await loadEvent(); // the form gives way to the registration status
        setJustRegistered(true);
      } else {
        setError(apiErrorText(t, data.error, "registrationFailed"));
        if (res.status === 409) await loadEvent(); // already registered, perhaps on another phone
      }
    } catch {
      setError(t("somethingWrong")); // no signal: trying again is safe, an account registers only once
    }
    setLoading(false);
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <LoadingBar />
      </div>
    );
  }

  const confirmedPlayers = event.registrations.filter((r) => (r.status === "confirmed" || r.status === "registered") && r.position === "player");
  const confirmedGK = event.registrations.filter((r) => (r.status === "confirmed" || r.status === "registered") && r.position === "goalkeeper");
  const waitingPlayers = event.registrations.filter((r) => r.status === "waiting" && r.position === "player");
  const waitingGK = event.registrations.filter((r) => r.status === "waiting" && r.position === "goalkeeper");
  const playerSpotsLeft = event.maxPlayers - confirmedPlayers.length;
  const gkSpotsLeft = event.maxGoalkeepers - confirmedGK.length;

  const positions = parseMatchPositions(event.matchPositions);
  const choiceMode = (event.choiceMode as ChoiceMode) || "rankAll";
  const goalkeeper = goalkeeperPosition(positions);
  const outfield = positions.filter((p) => p.id !== goalkeeper?.id);
  // Events without a goalkeeper position skip the role step
  // With one position left (futsal) there is nothing to rank
  const showRanking = (!goalkeeper || role === "player") && outfield.length > 1;
  const prefsComplete =
    role === "goalkeeper" || (goalkeeper && outfield.length === 1) ? prefs.length === 1 :
    outfield.length === 1 ? true :
    choiceMode === "single" ? prefs.length === 1 :
    choiceMode === "rankAll" ? prefs.length === outfield.length :
    prefs.length >= 1;
  const mine = event.registrations.find((r) => r.isMe);
  const activeRegs = event.registrations.filter((r) => r.status === "confirmed" || r.status === "registered");
  const waitingRegs = event.registrations.filter((r) => r.status === "waiting");

  const teams = parseTeamInfo(event.teamInfo, event.teamCount);
  const formation = event.matchMode ? slotsFromPositions(positions, isGameType(event.gameType) ? event.gameType : "miniSoccer") : [];
  const hasTeams = event.matchMode && event.registrations.some((r) => r.teamNumber !== null);
  const myTeam = mine?.teamNumber ? teams[mine.teamNumber - 1] : undefined;
  const myPosition = positions.find((p) => p.id === mine?.assignedPosition);
  // The same order as in the line-ups; -1 for a futsal player who comes on later
  const myPlace = mine?.teamNumber ? layoutTeam(positions, event.registrations.filter((r) => r.teamNumber === mine.teamNumber)
    .sort((a, b) => (a.turn ?? 0) - (b.turn ?? 0)).map((r) => ({ name: r.id, assignedPosition: r.assignedPosition })), event.gameType).spots.findIndex((s) => s.name === mine.id) : -1;
  const guideLink = (posId: string) => (
    <button type="button" onClick={() => setGuideFor(posId)} className="block mx-auto mt-1 px-2 py-1 text-xs text-blue-300 underline hover:text-blue-200">
      👀 {t("guideOpen")}
    </button>
  );

  function chooseRole(next: "player" | "goalkeeper") {
    if (next === role) return;
    setRole(next);
    if (next === "goalkeeper" && goalkeeper) setPrefs([goalkeeper.id]);
    else setPrefs(outfield.length === 1 ? [outfield[0].id] : []);
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <div className="max-w-3xl mx-auto px-4 pt-20 pb-12">
        <Link href="/" className="inline-flex items-center gap-2 px-4 py-2 mb-8 rounded-lg text-sm font-medium text-white transition hover:opacity-90" style={{ backgroundColor: primary }}>{t("backToHome")}</Link>

        <div className="bg-gray-800 rounded-xl p-6 md:p-8">
          <h1 className="text-3xl font-bold">{event.title}</h1>
          {/* Not repeated when the title already says it */}
          {eventTypeName(eventTypeOf(event.eventType, event.opponent)) !== event.title && (
            <span className="inline-block mt-1 px-2 py-0.5 rounded bg-gray-700 text-white text-xs font-semibold">{eventTypeName(eventTypeOf(event.eventType, event.opponent))}</span>
          )}
          <p className="text-lg text-white font-semibold">{matchup(event.opponent, event.title)}</p>
          <ResultCard result={event.result} opponent={event.opponent} teamInfo={event.teamInfo} />
          <div className="mt-4 space-y-2">
            <p className="whitespace-pre-line" style={{ color: readableOnDark(accent) }}>
              {eventTimeLines(event.eventDate, event.endDate, dateLocale)}
            </p>
            {isGameType(event.gameType) && <p className="text-white">⚽ {t(event.gameType)}</p>}
            {cleanSurface(event.surface) && <p className="text-white">🌱 {t("surfaceLabel")}: <span className="font-semibold text-white">{t(`surface_${cleanSurface(event.surface)!}`)}</span></p>}
            <p className="text-white">
              📍 {event.location}
              {cleanLocationUrl(event.locationUrl) && (
                <a href={cleanLocationUrl(event.locationUrl)!} target="_blank" rel="noopener noreferrer"
                  className="block w-fit mt-1 text-blue-400 underline hover:text-blue-300">
                  {t("locationLink")} →
                </a>
              )}
            </p>
            {event.description && <p className="text-white">{event.description}</p>}
            <div className="p-3 bg-gray-700 rounded-lg mt-4">
              {event.fee && <p className="text-white text-lg font-bold mb-2">HTM {formatRupiah(event.fee)}</p>}
              <p className="text-sm text-white">{t("transferTo")}</p>
              <BankAccountInfo value={event.bankAccount} />
            </div>
          </div>

          {event.matchMode ? (
          <div className="mt-6 grid grid-cols-2 gap-3">
            <div className="bg-gray-700 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-green-400">{activeRegs.length}/{event.maxPlayers}</p>
              <p className="text-xs text-white">{t("registeredCount")}</p>
            </div>
            <div className="bg-gray-700 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-blue-400">{event.teamCount}</p>
              <p className="text-xs text-white">{t("teamCount")}</p>
            </div>
            <div className="col-span-2 bg-gray-700/60 rounded-lg p-3 text-sm text-white">
              {t("positionsPerTeam")}: {positions.map((p) => `${p.name} ×${p.perTeam}`).join(" · ")}
            </div>
          </div>
          ) : (
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-gray-700 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-green-400">{confirmedPlayers.length}/{event.maxPlayers}</p>
              <p className="text-xs text-white">{t("registeredPlayers")}</p>
            </div>
            <div className="bg-gray-700 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-blue-400">{confirmedGK.length}/{event.maxGoalkeepers}</p>
              <p className="text-xs text-white">{t("registeredGoalkeepers")}</p>
            </div>
            {playerSpotsLeft > 0 ? (
              <div className="bg-green-900/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-green-400">{playerSpotsLeft}</p>
                <p className="text-xs text-white">{t("slotsLeft")} ({t("player")})</p>
              </div>
            ) : (
              <div className="bg-yellow-900/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-yellow-400">{waitingPlayers.length}</p>
                <p className="text-xs text-white">{t("waitingList")}</p>
              </div>
            )}
            {gkSpotsLeft > 0 ? (
              <div className="bg-blue-900/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-blue-400">{gkSpotsLeft}</p>
                <p className="text-xs text-white">{t("slotsLeft")} ({t("goalkeeper")})</p>
              </div>
            ) : (
              <div className="bg-yellow-900/30 rounded-lg p-3 text-center">
                <p className="text-2xl font-bold text-yellow-400">{waitingGK.length}</p>
                <p className="text-xs text-white">{t("waitingList")} ({t("goalkeeper")})</p>
              </div>
            )}
          </div>
          )}
        </div>

        {/* Registration Form */}
        {mine?.status === "cancelled" ? (
          <div className="rounded-xl p-6 mt-6 text-center font-semibold bg-red-900/40 text-red-300">
            {t("youCancelled")}
            <p className="text-sm font-normal text-white mt-1">{t("youCancelledHint")}</p>
          </div>
        ) : mine ? (
          <div ref={status} className={`rounded-xl p-6 mt-6 text-center font-semibold ${mine.status === "waiting" ? "bg-yellow-900/40 text-yellow-300" : "bg-green-900/50 text-green-300"}`}>
            {mine.status === "waiting" ? `⏳ ${t("youAreWaiting")}` : `✓ ${t("registeredSuccess")}`}
            <p className="text-sm font-normal text-white mt-1">{mine.name}</p>
            {event.matchMode && (myTeam ? (
              <div className="mt-4 bg-gray-800 rounded-xl p-4 text-white">
                <p className="text-sm font-normal text-white">{t("yourPosition")}</p>
                <p className="text-2xl font-bold break-words">{myPosition?.name ?? "-"}</p>
                <p className="mt-1 flex items-center justify-center gap-2">
                  <span className="w-4 h-4 rounded-full border border-white/70 shrink-0" style={{ backgroundColor: myTeam.color }} />
                  <span className="min-w-0 break-words">{myTeam.name || `${t("teamLabel")} ${mine.teamNumber}`}</span>
                </p>
                {myTeam.captain === mine.id && <p className="mt-1 text-yellow-300">Ⓒ {t("youAreCaptain")}</p>}
                {event.gameType === "futsal" && myPosition && myPosition.id !== goalkeeper?.id && (
                  <p className="mt-1 text-sm text-white">{mine.turn ? `${t("turnLabel")} ${mine.turn}` : t("startsFirst")}</p>
                )}
                {myPosition && (
                  <div className="mt-4 rounded-xl border-2 border-yellow-400 bg-gray-800 p-3 font-normal">
                    <h3 className="text-lg font-bold text-yellow-300">👤 {t("guideMine")}: {myPosition.name}</h3>
                    <p className="mt-1 mb-4 text-sm text-white">{t("guideMineHint")}</p>
                    <PositionGuide key={myPosition.id} positions={positions} positionId={myPosition.id} gameType={event.gameType} place={myPlace} />
                    {myPlace >= 0 && (
                      <div className="mt-8 border-t border-gray-600 pt-6">
                        <p className="mb-2 font-bold text-yellow-300">{t("guideMineStrategy")}</p>
                        <StrategyGuide gameType={event.gameType} positions={positions} strategy={event.strategy} mine={myPlace} />
                      </div>
                    )}
                  </div>
                )}
                <p className="mt-4 rounded-lg bg-blue-900/40 text-blue-200 text-sm font-normal p-3">🔁 {t("swapHint")}</p>
              </div>
            ) : (
              <div className="mt-4 text-sm font-normal text-white">
                {mine.status !== "waiting" && <p>{t("positionLater")}</p>}
              </div>
            ))}
          </div>
        ) : event.status === "open" ? (
          <div className="bg-gray-800 rounded-xl p-6 md:p-8 mt-6">
            <h2 className="text-xl font-bold mb-4">{t("registerPlay")}</h2>
            {error && <div className="p-4 rounded-lg mb-4 bg-red-900/50 text-red-300">{error}</div>}
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-white">{t("registerAs")} <Link href="/profil" className="font-semibold text-white underline">{nickname}</Link></p>
              <div>
                <label htmlFor="whatsapp" className="block text-white text-sm mb-1">{t("whatsappNumber")} <span className="text-red-400">*</span></label>
                <input id="whatsapp" type="tel" inputMode="tel" autoComplete="tel" required pattern="\+?[0-9]{8,15}" title={t("phoneInvalid")}
                  value={phone} onChange={(e) => setPhone(phoneInput(e.target.value))} placeholder="+6281234567890"
                  className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white" />
                <p className="text-xs text-white mt-1">{t("whatsappHint")}</p>
              </div>
              <div>
                <label htmlFor="invited-by" className="block text-white text-sm mb-1">{t("invitedByLabel")}</label>
                <input id="invited-by" value={invitedBy} onChange={(e) => setInvitedBy(e.target.value)} list="invited-names" maxLength={60}
                  className="w-full px-3 py-2 rounded-lg bg-gray-700 border border-gray-600 text-white" />
                <datalist id="invited-names">
                  {event.registrations.map((r) => <option key={r.id} value={r.name} />)}
                </datalist>
                <p className="text-xs text-white mt-1">{t("invitedByHint")}</p>
              </div>
              {event.matchMode ? (
              <>
              {goalkeeper && (
              <div>
                <label className="block text-white text-sm mb-1">{t("registerAs")} <span className="text-red-400">*</span></label>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                  <button type="button" onClick={() => chooseRole("player")} aria-pressed={role === "player"}
                    className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition select-none ${
                      role === "player" ? "border-green-500 bg-green-900/30" : "border-gray-600 bg-gray-700"
                    }`}>
                    <span className="text-lg">⚽</span>
                    <span className="text-white font-medium">{t("player")}</span>
                  </button>
                  {outfield.length === 1 && guideLink(outfield[0].id)}
                  </div>
                  <div>
                  <button type="button" onClick={() => chooseRole("goalkeeper")} aria-pressed={role === "goalkeeper"}
                    className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition select-none ${
                      role === "goalkeeper" ? "border-blue-500 bg-blue-900/30" : "border-gray-600 bg-gray-700"
                    }`}>
                    <span className="text-lg">🧤</span>
                    <span className="text-white font-medium">{t("goalkeeper")}</span>
                  </button>
                  {guideLink(goalkeeper.id)}
                  </div>
                </div>
              </div>
              )}
              {showRanking && (
              <div>
                <label className="block text-white text-sm mb-1">{t("positionPriority")} <span className="text-red-400">*</span></label>
                {prefs.length > 0 && (
                  <ol className="mb-2 flex flex-wrap gap-2">
                    {prefs.map((id, n) => (
                      <li key={id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg border-2 border-green-500 bg-green-900/30 text-sm text-white">
                        {choiceMode !== "single" && <span className="w-5 h-5 flex items-center justify-center rounded-full bg-green-600 text-xs font-bold">{n + 1}</span>}
                        {outfield.find((p) => p.id === id)?.name}
                      </li>
                    ))}
                  </ol>
                )}
                <button type="button" onClick={() => setRanking(true)}
                  className={`w-full px-4 py-3 rounded-lg border-2 font-medium text-white ${prefs.length > 0 ? "border-gray-600 bg-gray-700" : "border-dashed border-green-500 bg-green-900/20"}`}>
                  {prefs.length > 0 ? `✏️ ${t("rankChange")}` : `👆 ${t("rankChoose")}`}
                </button>
                {prefs.length > 0 && !prefsComplete && <p className="text-yellow-300 text-xs mt-1">{t("rankNotDone")}</p>}
                {ranking && (
                  <PriorityPopup title={t("positionPriority")} positions={outfield} mode={choiceMode} value={prefs}
                    onSave={setPrefs} onClose={() => setRanking(false)} onGuide={setGuideFor} />
                )}
              </div>
              )}
              </>
              ) : (
              <div>
                <label className="block text-white text-sm mb-1">{t("position")} <span className="text-red-400">*</span></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg cursor-pointer border-2 transition select-none ${
                    form.position === "player" ? "border-green-500 bg-green-900/30" : "border-gray-600 bg-gray-700"
                  }`}>
                    <input type="radio" name="position" value="player" checked={form.position === "player"}
                      onChange={() => setForm((f) => ({ ...f, position: "player" }))} className="hidden" />
                    <span className="text-lg">⚽</span>
                    <span className="text-white font-medium">{t("player")}</span>
                    <span className="text-xs text-white">({confirmedPlayers.length}/{event.maxPlayers})</span>
                  </label>
                  <label className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg cursor-pointer border-2 transition select-none ${
                    form.position === "goalkeeper" ? "border-blue-500 bg-blue-900/30" : "border-gray-600 bg-gray-700"
                  }`}>
                    <input type="radio" name="position" value="goalkeeper" checked={form.position === "goalkeeper"}
                      onChange={() => setForm((f) => ({ ...f, position: "goalkeeper" }))} className="hidden" />
                    <span className="text-lg">🧤</span>
                    <span className="text-white font-medium">{t("goalkeeper")}</span>
                    <span className="text-xs text-white">({confirmedGK.length}/{event.maxGoalkeepers})</span>
                  </label>
                </div>
              </div>
              )}
              {event.matchMode && showRanking && (
                <p className="rounded-lg bg-yellow-900/30 p-3 text-sm text-yellow-200">⚠️ {t("priorityShort")}</p>
              )}
              <button
                type="submit"
                disabled={loading || (event.matchMode && !prefsComplete)}
                className="w-full py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-semibold transition disabled:opacity-50"
              >
                {loading ? t("registering") : t("registerNow")}
              </button>
            </form>
          </div>
        ) : (
          <div className="bg-gray-800 rounded-xl p-6 mt-6 text-center">
            <p className="text-red-400 font-semibold">{t("registrationClosed")}</p>
          </div>
        )}

        {guideFor && <PositionGuideModal positions={positions} positionId={guideFor} gameType={event.gameType} onClose={closeGuide} />}

        {event.matchMode && (
          <>
            {hasTeams && (
              <div className="bg-gray-800 rounded-xl p-6 md:p-8 mt-6">
                <h2 className="text-xl font-bold mb-4">{t("teamsTitle")}</h2>
                <p className="mb-4 rounded-lg bg-blue-900/40 text-blue-200 text-sm p-3">🔁 {t("swapHint")}</p>
                <TeamLineups teams={teams} members={event.registrations} positions={positions} gameType={event.gameType} myTeam={mine?.teamNumber ?? null} />
                <TeamCards teams={teams} members={event.registrations} positions={positions} />
              </div>
            )}
            {/* With teams, the pitch above them shows who plays where */}
            {!hasTeams && formation.length > 0 && (
              <div className="bg-gray-800 rounded-xl p-6 md:p-8 mt-6">
                <h2 className="text-xl font-bold mb-1">{t("formationPreview")}</h2>
                <p className="text-sm text-white mb-4">{t("formationPreviewHint")}</p>
                <div className="max-w-xs mx-auto"><FormationPitch slots={formation} color={teams[0]?.color} marks={formation.map((s) => s.name)} /></div>
              </div>
            )}
            {/* The whole team; what one player does is in the guide above, once the teams are made */}
            <div className="mt-6 rounded-xl border-2 border-blue-400 bg-gray-800 p-4 md:p-8 text-center">
              <h3 className="text-lg font-bold text-blue-300">👥 {t("guideTeam")}</h3>
              <p className="mt-1 mb-4 text-sm text-white">{t("guideTeamHint")}</p>
              <StrategyGuide gameType={event.gameType} positions={positions} strategy={event.strategy} />
            </div>
            <div ref={rules} className="mt-6"><MatchGuide tryIt={false} defaultOpen={justRegistered} /></div>
            <RulesPopup eventId={event.id} />
            <div className="bg-gray-800 rounded-xl p-6 md:p-8 mt-6">
              <h2 className="text-xl font-bold mb-4">{t("participants")} ({activeRegs.length})</h2>
              {activeRegs.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {activeRegs.map((r, i) => (
                    <div key={r.id} className="flex items-center gap-2 p-2 bg-gray-700 rounded">
                      <span className="w-6 h-6 flex items-center justify-center bg-green-600 text-white rounded-full text-xs">{i + 1}</span>
                      <span className="text-sm text-white truncate">{r.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-white text-sm">{t("noRegistrations")}</p>
              )}
              {waitingRegs.length > 0 && (
                <>
                  <h3 className="text-lg font-semibold mt-6 mb-3 text-yellow-400">{t("waitingList")} ({waitingRegs.length})</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {waitingRegs.map((r, i) => (
                      <div key={r.id} className="flex items-center gap-2 p-2 bg-gray-700 rounded">
                        <span className="w-6 h-6 flex items-center justify-center bg-yellow-600 text-white rounded-full text-xs">{i + 1}</span>
                        <span className="text-sm text-white truncate">{r.name}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {!event.matchMode && <>
        {/* Goalkeeper List */}
        <div className="bg-gray-800 rounded-xl p-6 md:p-8 mt-6">
          <h2 className="text-xl font-bold mb-4">{t("goalkeeperList")} ({confirmedGK.length})</h2>
          {confirmedGK.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {confirmedGK.map((r, i) => (
                <div key={r.id} className="flex items-center gap-2 p-2 bg-gray-700 rounded">
                  <span className="w-6 h-6 flex items-center justify-center bg-blue-600 text-white rounded-full text-xs">{i + 1}</span>
                  <span className="text-sm text-white truncate">🧤 {r.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-white text-sm">{t("noRegistrations")}</p>
          )}

          {waitingGK.length > 0 && (
            <>
              <h3 className="text-lg font-semibold mt-6 mb-3 text-yellow-400">🧤 {t("waitingList")} {t("goalkeeper")} ({waitingGK.length})</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {waitingGK.map((r, i) => (
                  <div key={r.id} className="flex items-center gap-2 p-2 bg-gray-700 rounded">
                    <span className="w-6 h-6 flex items-center justify-center bg-yellow-600 text-white rounded-full text-xs">{i + 1}</span>
                    <span className="text-sm text-white truncate">🧤 {r.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Player List */}
        <div className="bg-gray-800 rounded-xl p-6 md:p-8 mt-6">
          <h2 className="text-xl font-bold mb-4">{t("playerList")} ({confirmedPlayers.length})</h2>
          {confirmedPlayers.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {confirmedPlayers.map((r, i) => (
                <div key={r.id} className="flex items-center gap-2 p-2 bg-gray-700 rounded">
                  <span className="w-6 h-6 flex items-center justify-center bg-green-600 text-white rounded-full text-xs">{i + 1}</span>
                  <span className="text-sm text-white truncate">{r.name}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-white text-sm">{t("noRegistrations")}</p>
          )}

          {waitingPlayers.length > 0 && (
            <>
              <h3 className="text-lg font-semibold mt-6 mb-3 text-yellow-400">⚽ {t("waitingList")} {t("player")} ({waitingPlayers.length})</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {waitingPlayers.map((r, i) => (
                  <div key={r.id} className="flex items-center gap-2 p-2 bg-gray-700 rounded">
                    <span className="w-6 h-6 flex items-center justify-center bg-yellow-600 text-white rounded-full text-xs">{i + 1}</span>
                    <span className="text-sm text-white truncate">{r.name}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        </>}
      </div>
    </div>
  );
}
