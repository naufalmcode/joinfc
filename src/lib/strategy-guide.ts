// The team's simple tactics, each as a few movements on the animated board.
// Pure functions only, no "@/" imports, so the tests can load this file.
import type { Point, Step } from "./position-guide.ts";

export interface Tip { key: string; title: string; steps: Step[]; texts: string[]; /** What the player who watches does, per step. */ duties?: string[] }
/** Indonesian, English. */
type Line = readonly [string, string];
type Move = readonly [Partial<Step> & { me: Point }, Line];

/** Our keeper first, their keeper last. */
const MATES: Point[] = [[0.5, 0.06], [0.22, 0.34], [0.8, 0.36], [0.5, 0.76]];
const FOES: Point[] = [[0.5, 0.62], [0.28, 0.72], [0.72, 0.72], [0.5, 0.965]];

const mates = (changes: Record<number, Point>) => MATES.map((p, i) => changes[i] ?? p);
const foes = (changes: Record<number, Point>) => FOES.map((p, i) => changes[i] ?? p);

/** Fills in the ball beside whoever has it. */
function complete(s: Partial<Step> & { me: Point }): Step {
  const full = { zone: "normal" as const, mates: MATES, foes: FOES, holder: "me" as const, ...s };
  const [x, y] = full.holder === "me" ? full.me : full.holder === "foe" ? full.foes[0] : full.mates[full.holder];
  return { ...full, ball: s.ball ?? (s.goal ? [0.5, 0.99] : [x + 0.045, y + (full.holder === "foe" ? -0.02 : 0.02)]) };
}

const marked = { mates: mates({ 1: [0.2, 0.6], 2: [0.8, 0.58], 3: [0.5, 0.78] }), foes: foes({ 0: [0.5, 0.67], 1: [0.24, 0.69], 2: [0.68, 0.3] }) };
const LOOK: Move[] = [
  [{ me: [0.5, 0.4], ...marked, look: [[0.2, 0.6], [0.5, 0.78], [0.8, 0.58]] }, ["Pegang bola? Angkat kepala, lihat teman dulu.", "Got the ball? Head up, look for teammates first."]],
  [{ me: [0.5, 0.4], ...marked, look: [[0.8, 0.58]] }, ["Yang kiri dan depan dijaga. Yang kanan kosong!", "Left and front are marked. The right is free!"]],
  [{ me: [0.5, 0.4], ...marked, holder: 2 }, ["Oper ke teman yang kosong.", "Pass to the teammate who is free."]],
];

const behindFoe = { mates: mates({ 1: [0.22, 0.42], 2: [0.82, 0.3] }), foes: foes({ 0: [0.42, 0.51], 1: [0.24, 0.54] }) };
const SPACE: Move[] = [
  [{ me: [0.6, 0.6], ...behindFoe, holder: 1 }, ["Teman pegang bola dan ditekan. Kamu tertutup lawan.", "Your teammate is under pressure. An opponent blocks you."]],
  [{ me: [0.5, 0.33], ...behindFoe, holder: 1 }, ["Jangan diam. Lari ke ruang kosong, dekati teman.", "Do not stand still. Run into space, close to your teammate."]],
  [{ me: [0.5, 0.33], ...behindFoe }, ["Sekarang teman gampang mengoper ke kamu.", "Now it is easy to pass to you."]],
];

const RETURN: Move[] = [
  [{ me: [0.78, 0.3], mates: mates({ 2: [0.6, 0.48] }), holder: 2 }, ["Ini posisi awalmu.", "This is your position."]],
  [{ me: [0.86, 0.82], mates: mates({ 2: [0.6, 0.5] }), holder: 2 }, ["Mau maju dan keluar posisi? Boleh.", "Want to go forward, out of position? Fine."]],
  [{ me: [0.86, 0.82], mates: mates({ 2: [0.6, 0.38] }), foes: foes({ 0: [0.7, 0.5] }), holder: "foe", zone: "danger" }, ["Bola hilang! Tempatmu kosong.", "The ball is lost! Your place is empty."]],
  [{ me: [0.78, 0.3], mates: mates({ 2: [0.56, 0.36] }), foes: foes({ 0: [0.74, 0.46] }), holder: "foe", zone: "safe" }, ["Harus mau capek: lari balik ke posisi semula.", "Be ready to work: run back to where you were."]],
];

const short = { mates: mates({ 1: [0.26, 0.38], 2: [0.72, 0.42] }) };
const PASSING: Move[] = [
  [{ me: [0.5, 0.26], ...short }, ["Utamakan umpan pendek ke teman yang dekat.", "Choose short passes to a teammate nearby first."]],
  [{ me: [0.5, 0.26], ...short, holder: 2 }, ["Pendek lebih gampang sampai.", "A short pass is more likely to arrive."]],
  [{ me: [0.5, 0.26], ...short, holder: "foe", zone: "danger" }, ["Umpan jauh terus? Gampang direbut lawan.", "Long balls all the time? Easily taken by them."]],
  [{ me: [0.5, 0.26], mates: mates({ 1: [0.26, 0.38], 2: [0.72, 0.42], 3: [0.84, 0.84] }), foes: foes({ 2: [0.64, 0.7] }), holder: 3, zone: "safe" }, ["Teman di depan kosong dan kamu pede umpan jauh? Gas aja!", "Teammate free up front and feeling confident? Go for the long ball!"]],
];

const open = { foes: foes({ 0: [0.3, 0.6], 1: [0.2, 0.76], 2: [0.76, 0.74] }), mates: mates({ 3: [0.7, 0.86] }) };
const SHOOT: Move[] = [
  [{ me: [0.5, 0.62], ...open, look: [[0.5, 0.94]] }, ["Depanmu terbuka? Boleh coba tembak dari jauh.", "Open in front of you? Try a shot from far."]],
  [{ me: [0.5, 0.62], ...open, goal: "ours" }, ["Tembak! Kalau tidak gol, tidak apa-apa.", "Shoot! No goal is no problem."]],
];

const line = { foes: foes({ 0: [0.4, 0.58], 1: [0.28, 0.76], 2: [0.72, 0.76] }), mates: mates({ 3: [0.56, 0.48] }), offside: 0.76 };
const OFFSIDE: Move[] = [
  [{ me: [0.5, 0.87], ...line, holder: 3, zone: "danger", sign: "OFFSIDE!" }, ["Kamu lewat dari bek terakhir saat bola dioper: offside.", "You are beyond the last defender when the ball is passed: offside."]],
  [{ me: [0.5, 0.74], ...line, holder: 3, zone: "safe" }, ["Tunggu sejajar dengan bek terakhir lawan.", "Wait level with their last defender."]],
  [{ me: [0.5, 0.75], ...line, ball: [0.53, 0.64] }, ["Bola sudah dioper, baru lari!", "Run only once the ball has been passed!"]],
  [{ me: [0.5, 0.87], ...line }, ["Wasitnya cuma 1, keputusan bisa salah. Maklumi dan lanjut main.", "There is only 1 referee, who can be wrong. Accept it and play on."]],
];

const DUEL: Move[] = [
  [{ me: [0.4, 0.42], foes: foes({ 0: [0.6, 0.6] }), ball: [0.5, 0.51] }, ["Bola 50:50, kamu dan lawan sama-sama bisa ambil.", "A 50:50 ball: you and an opponent can both reach it."]],
  [{ me: [0.46, 0.47], foes: foes({ 0: [0.54, 0.54] }), ball: [0.56, 0.46], zone: "danger", sign: "💥" }, ["Jangan terlalu dipaksa sampai tabrakan.", "Do not force it until you crash."]],
  [{ me: [0.46, 0.38], foes: foes({ 0: [0.54, 0.54] }), holder: "foe", zone: "safe" }, ["Mundur sedikit dan jaga ruang. Ingat, Senin kerja!", "Step back and guard the space. Remember, work on Monday!"]],
];

const TIPS: { key: string; title: Line; moves: Move[]; football?: boolean }[] = [
  { key: "look", title: ["Lihat teman", "Look up"], moves: LOOK },
  { key: "space", title: ["Cari ruang", "Find space"], moves: SPACE },
  { key: "return", title: ["Mau balik", "Run back"], moves: RETURN },
  { key: "passing", title: ["Umpan pendek", "Short passes"], moves: PASSING },
  { key: "shoot", title: ["Tembak jauh", "Long shot"], moves: SHOOT },
  { key: "offside", title: ["Awas offside", "Offside"], moves: OFFSIDE, football: true },
  { key: "duel", title: ["Bola 50:50", "50:50 ball"], moves: DUEL },
];

/** Offside only exists in football. */
export function strategyTips(gameType: string | null, lang: "id" | "en"): Tip[] {
  const n = lang === "id" ? 0 : 1;
  return TIPS.filter((tip) => !tip.football || gameType === "football").map(({ key, title, moves }) => ({
    key, title: title[n], steps: moves.map(([s]) => complete(s)), texts: moves.map(([, text]) => text[n]),
  }));
}
