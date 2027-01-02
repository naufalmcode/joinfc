// The film of the club's own tactics in 4-3-3 (Defend), as docs/PRD_ANIMASI_433.md tells it:
// key frames at 30 pictures a second, players easing from one to the next, the ball from foot to foot.
// A place is [x, y]: x from the own goal (0) to theirs (100), y from the left touchline (0) to the right (100).
import { matchFormation } from "./formations.ts";
import { cleanStrategy } from "./team-strategy.ts";
import type { MatchPosition } from "./team-split.ts";

export type Spot = [number, number];
export const US = ["GK", "LB", "CB1", "CB2", "RB", "CDM1", "CDM2", "CM", "LW", "RW", "ST"] as const;
export const THEM = ["oGK", "oLB", "oCB1", "oCB2", "oRB", "oCM1", "oCM2", "oCAM", "oLW", "oRW", "oST"] as const;
export type Us = (typeof US)[number];
type Them = (typeof THEM)[number];
type Who = Us | Them;
export type Words = [id: string, en: string];

export const FPS = 30;
export const FRAME_MS = 1000 / FPS;
/** Pictures the end stays on the screen before it starts again. */
export const HOLD = 36;

export const BASE: Record<Us, Spot> = {
  GK: [6, 50], LB: [22, 18], CB1: [19, 39], CB2: [19, 61], RB: [22, 82], CDM1: [34, 38], CDM2: [34, 62], CM: [48, 50], LW: [64, 18], RW: [64, 82], ST: [73, 50],
};

export interface KeyStep {
  frame: number;
  /** Who has the ball on this frame, or where it lies. */
  ball: Who | Spot;
  us: Partial<Record<Us, Spot>>;
  them: Partial<Record<Them, Spot>>;
  text: Words;
  /** The ball flies to get here. */
  loft?: boolean;
  /** Taken by the other team on the way. */
  stolen?: boolean;
  /** For the film of one position: its place is left empty here. */
  mark?: "empty";
}
export interface Scenario<K extends string = "attack" | "hold" | "lost" | "defend"> {
  key: K;
  title: Words;
  total: number;
  zone?: { label: Words; from: number; to: number; left: number; right: number };
  steps: KeyStep[];
}

/** Their places when our attack starts. */
const PRESS: Record<Them, Spot> = {
  oGK: [95, 50], oLB: [76, 80], oCB1: [79, 60], oCB2: [79, 40], oRB: [76, 20], oCM1: [57, 62], oCM2: [54, 36], oCAM: [43, 50], oLW: [42, 84], oRW: [43, 16], oST: [29, 49],
};
const s = (frame: number, ball: Who | Spot, us: KeyStep["us"], them: KeyStep["them"], id: string, en: string, more: Pick<KeyStep, "loft" | "stolen"> = {}): KeyStep =>
  ({ frame, ball, us, them, text: [id, en], ...more });

export const SCENARIOS: Scenario[] = [
  {
    key: "attack", title: ["Menyerang", "Attacking"], total: 270,
    zone: { label: ["JALUR SERANG KANAN", "ROUTE ON THE RIGHT"], from: 30, to: 86, left: 56, right: 96 },
    steps: [
      s(0, "GK", BASE, PRESS, "Mulai dari kiper. Semua siap di posisinya.", "Start with the keeper. Everyone is in place."),
      s(26, "CB2", { CB1: [17, 30], CB2: [17, 70], CDM1: [33, 39], CDM2: [33, 60], RB: [27, 85], LB: [22, 16] }, { oST: [28, 70] },
        "Kiper mengoper ke CB kanan. Dua CB melebar, RB bersiap naik.", "The keeper passes to the right CB. Both CBs spread, RB gets ready."),
      s(56, "CDM1", { CDM1: [34, 41], CDM2: [33, 66], RB: [39, 88], RW: [69, 85], LB: [22, 20], CM: [50, 55] }, { oST: [29, 69], oCAM: [45, 49], oCM2: [48, 34], oLW: [45, 78] },
        "CB kanan mengoper ke CDM kiri di tengah.", "The right CB passes to the left CDM in the middle."),
      s(88, "CDM2", { CDM2: [36, 65], RB: [52, 91], RW: [74, 88], LB: [22, 23], CB1: [20, 42], CB2: [21, 63], CM: [53, 59] }, { oST: [30, 52], oCAM: [45, 55], oCM1: [54, 70], oCM2: [50, 46], oLW: [50, 74] },
        "CDM kiri ke CDM kanan. RB dan RW maju, LB tetap di belakang jadi bek ke-3.", "Left CDM to right CDM. RB and RW go up, LB stays as the third defender."),
      s(122, "RB", { RB: [61, 91], RW: [76, 89], CDM1: [41, 44], CDM2: [41, 65], CM: [58, 64], ST: [78, 52], LW: [70, 22], CB1: [24, 40], CB2: [26, 62], LB: [25, 22] }, { oCM1: [55, 72], oLB: [76, 80], oCAM: [48, 56], oLW: [49, 72], oST: [34, 52] },
        "CDM kanan mengoper ke RB yang sudah naik tinggi.", "The right CDM passes to RB, who is high up now."),
      s(152, "CM", { CM: [68, 70], RB: [63, 91], RW: [79, 90], ST: [79, 52], LW: [73, 25] }, { oCM1: [60, 64], oLB: [78, 80], oLW: [55, 82], oCB1: [82, 58], oCB2: [81, 42], oRB: [79, 24] },
        "RB mengoper menyilang ke CM di celah kanan.", "RB passes inside to CM in the right half-space."),
      s(184, "RW", { CM: [73, 67], RW: [81, 88], ST: [82, 52], LW: [78, 29], CDM1: [48, 42], CDM2: [50, 64], RB: [68, 91] }, { oLB: [78, 76], oCB1: [90, 63], oCB2: [85, 44], oRB: [83, 26], oCM1: [66, 60], oLW: [60, 84] },
        "CM mengoper ke RW, lalu CM dan ST lari ke depan.", "CM passes to RW, then CM and ST run forward."),
      s(214, "ST", { ST: [89, 48], CM: [85, 62], LW: [87, 34], RW: [84, 86], CDM1: [54, 40], CDM2: [57, 62] }, { oLB: [80, 76], oCB1: [93, 66], oCB2: [90, 40], oRB: [89, 27], oCM1: [76, 58], oCM2: [62, 44], oGK: [96, 51] },
        "CM dan ST masuk kotak penalti, LW ke tiang jauh. RW umpan datar tajam ke ST!", "CM and ST are in the box, LW at the far post. RW drills it to ST!"),
      s(242, [99.6, 44.5], { ST: [90, 48], CM: [87, 59], LW: [89, 34] }, { oGK: [96, 56] },
        "ST menembak ke tiang jauh!", "ST shoots for the far post!"),
      s(270, [100.8, 44.2], {}, {}, "Bola bersarang di jaring.", "The ball is in the net."),
    ],
  },
  {
    key: "hold", title: ["Menguasai Bola", "In possession"], total: 300,
    steps: [
      s(0, "GK", BASE, PRESS, "Bola di kiper. Ia pilihan aman paling belakang.", "The keeper has it: the safe choice at the back."),
      s(32, "CB2", { CB1: [18, 30], CB2: [19, 70], CDM1: [34, 39], CDM2: [34, 61] }, { oST: [29, 69] },
        "Umpan pendek yang aman ke CB kanan.", "A short, safe pass to the right CB."),
      s(66, "CDM1", { CDM1: [35, 41], RB: [30, 92], RW: [66, 92], CM: [49, 54] }, { oST: [29, 68], oCAM: [45, 49], oCM2: [48, 34], oLW: [42, 82] },
        "CB kanan ke CDM kiri. RB dan RW melebar untuk memancing lawan.", "Right CB to left CDM. RB and RW go wide to draw them."),
      s(100, "CDM2", { CDM2: [36, 65], RB: [36, 92], CM: [52, 58] }, { oST: [29, 52], oCAM: [45, 55], oCM1: [53, 70], oCM2: [49, 46], oLW: [46, 80] },
        "CDM kiri ke CDM kanan. Lawan mulai condong ke kanan.", "Left CDM to right CDM. They start leaning to the right."),
      s(132, "RB", { RB: [42, 92], CM: [54, 66], RW: [68, 92] }, { oLW: [47, 82], oCM1: [53, 72], oLB: [66, 87] },
        "RB menerima bola, tapi jalan ke CM dan RW dijaga rapat.", "RB gets it, but CM and RW are closely marked."),
      s(168, "CDM1", { CDM1: [38, 42], CDM2: [32, 66], CM: [52, 58] }, { oCAM: [46, 55], oST: [30, 54], oLW: [47, 80] },
        "Jangan dipaksa. Putar balik ke CDM kiri.", "Do not force it. Back to the left CDM."),
      s(204, "LB", { LB: [36, 10], LW: [60, 10], CDM2: [36, 60], CB1: [22, 36] }, { oRW: [48, 22], oCM2: [50, 36], oCAM: [46, 50], oLW: [44, 76], oRB: [71, 20] },
        "Ganti arah ke LB yang kosong di sisi kiri.", "Switch to LB, who is free on the left."),
      s(238, "LW", { LW: [58, 9], LB: [38, 11] }, { oRB: [68, 17], oRW: [48, 24] },
        "LB ke LW. Tahan bola dan tarik lawan keluar.", "LB to LW. Keep it and pull them out."),
      s(270, "CB1", { CB1: [30, 34], CB2: [22, 62], CDM1: [40, 44] }, { oRW: [47, 30], oCM2: [51, 40], oST: [32, 53] },
        "Kembalikan ke CB kiri.", "Back to the left CB."),
      s(300, "GK", { GK: [8, 50], CB1: [22, 36] }, { oRW: [44, 22], oST: [30, 50] },
        "Balik ke kiper. Ulangi sampai ada celah.", "Back to the keeper. Again until there is a gap."),
    ],
  },
  {
    key: "lost", title: ["Bola Hilang", "Ball lost"], total: 240,
    zone: { label: ["JAGA RUANG RB", "COVER FOR RB"], from: 14, to: 48, left: 68, right: 96 },
    steps: [
      s(0, "CM",
        { GK: [12, 50], LB: [30, 18], CB1: [24, 38], CB2: [24, 62], RB: [62, 90], CDM1: [44, 42], CDM2: [42, 62], CM: [68, 68], LW: [72, 22], RW: [80, 88], ST: [80, 52] },
        { oGK: [95, 50], oLB: [82, 80], oCB1: [86, 60], oCB2: [85, 40], oRB: [82, 24], oCM1: [69, 55], oCM2: [62, 36], oCAM: [55, 55], oLW: [52, 83], oRW: [52, 16], oST: [31, 50] },
        "RB, CM, RW, dan ST sudah tinggi di sisi kanan.", "RB, CM, RW and ST are high up on the right."),
      s(30, "oCM1", { CM: [68, 66], RB: [60, 90], RW: [77, 86] }, { oCM1: [69, 57] },
        "BOLA HILANG! Umpan CM dipotong gelandang lawan.", "BALL LOST! Their midfielder cuts out CM's pass.", { stolen: true }),
      s(72, "oCAM", { CM: [63, 67], RW: [68, 80], ST: [74, 55], RB: [54, 91], CDM2: [40, 72], CB2: [24, 64] }, { oCAM: [56, 58], oCM1: [68, 58], oLW: [48, 85] },
        "Tekan 5 detik pertama: CM dan RW ke pembawa bola, ST tutup operan balik.", "Press for 5 seconds: CM and RW close down, ST blocks the pass back."),
      s(118, "oLW", { CDM2: [36, 81], LB: [24, 30], CB1: [22, 47], CB2: [24, 66], LW: [52, 30], RB: [46, 91], CDM1: [38, 52], CM: [54, 60], RW: [60, 78], ST: [68, 52] }, { oLW: [42, 86], oCAM: [50, 59], oST: [28, 50] },
        "CDM kanan menjaga ruang RB. LB merapat jadi 3 bek bersama dua CB.", "The right CDM covers for RB. LB tucks in to make three at the back."),
      s(164, "oLW", { RB: [32, 92], CDM2: [33, 80], CDM1: [30, 56], CB1: [19, 48], CB2: [20, 66], LB: [22, 32], CM: [46, 66], RW: [54, 78], LW: [46, 24], ST: [62, 50] }, { oLW: [38, 86], oCAM: [46, 57], oCM1: [55, 66], oST: [26, 50] },
        "RB sudah kembali. Berdua dengan CDM kanan mengurung lawan.", "RB is back and boxes them in with the right CDM."),
      s(204, "oCM1", { LB: [24, 18], CB1: [22, 39], CB2: [22, 61], RB: [27, 84], LW: [43, 15], CDM1: [37, 38], CDM2: [37, 64], CM: [43, 52], RW: [47, 93], ST: [57, 50] }, { oCM1: [52, 70], oCAM: [48, 44], oLW: [36, 90], oST: [30, 50] },
        "Lawan tidak bisa maju, terpaksa mengoper ke belakang.", "They cannot go forward and have to pass back."),
      s(240, "oCM1", { CM: [46, 53], ST: [56, 50] }, { oCM1: [54, 70] },
        "Aman. Tim sudah rapat lagi (4-5-1).", "Safe. The team is compact again (4-5-1)."),
    ],
  },
  {
    key: "defend", title: ["Bertahan", "Defending"], total: 270,
    zone: { label: ["ZONE 14", "ZONE 14"], from: 15.5, to: 30, left: 35, right: 65 },
    steps: [
      s(0, "oCB1",
        { GK: [8, 50], LB: [26, 20], CB1: [23, 40], CB2: [23, 60], RB: [26, 80], CDM1: [32, 42], CDM2: [32, 58], CM: [44, 50], LW: [46, 18], RW: [46, 82], ST: [62, 51] },
        { oGK: [92, 50], oLB: [60, 88], oCB1: [68, 62], oCB2: [68, 38], oRB: [60, 12], oCM1: [54, 66], oCM2: [54, 34], oCAM: [39, 49], oLW: [43, 87], oRW: [43, 13], oST: [27, 50] },
        "Blok rapat. ST di antara dua bek lawan, dua CDM menjaga depan kotak (Zone 14).", "A compact block. ST between their CBs, both CDMs guard zone 14."),
      s(44, "oLB", { ST: [62, 58], RW: [50, 80], CM: [44, 57], LW: [45, 25], CDM2: [32, 61] }, { oLB: [59, 89] },
        "ST menekan pelan, memaksa lawan mengoper ke pinggir.", "ST presses gently and forces the pass wide."),
      s(92, "oLW", { RB: [33, 84], RW: [43, 80], CDM2: [32, 70], LB: [21, 34], CB1: [20, 47], CB2: [21, 62], CDM1: [31, 50], ST: [56, 56] }, { oLW: [39, 87], oCAM: [36, 54], oLB: [54, 90], oCM1: [50, 66] },
        "Kurung di sisi kanan: RB menekan, RW membantu, CDM kanan menutup dalam.", "Trap on the right: RB presses, RW helps, the right CDM shuts the inside."),
      s(140, "oCAM", { CM: [40, 57], CDM1: [28, 46], CDM2: [28, 63], RW: [44, 74], ST: [56, 50] }, { oCAM: [35, 56], oLW: [40, 88], oRW: [38, 13], oCM2: [52, 34] },
        "Lawan ke tengah. CM dan dua CDM langsung menutup depan kotak.", "They go inside. CM and both CDMs shut the front of the box."),
      s(188, "oRW", { LB: [29, 19], LW: [40, 17], CB1: [22, 34], CB2: [21, 50], RB: [25, 68], CDM1: [29, 33], CDM2: [29, 52], CM: [40, 40], RW: [44, 64], ST: [56, 40] }, { oRW: [34, 13], oCAM: [37, 55], oLW: [40, 80], oST: [26, 42] },
        "Semua bergeser ke kiri. LB dan LW menjaga sisi.", "Everyone shifts left. LB and LW lock the side."),
      s(232, "GK", { GK: [12, 25], LB: [22, 16], CB1: [18, 38], CB2: [19, 54] }, { oST: [19, 30], oRW: [30, 12] },
        "Bola lambung ke belakang LB, kiper maju menyapu!", "A lofted ball behind LB, the keeper comes out and sweeps it!", { loft: true }),
      s(270, "GK", { GK: [12, 30], LB: [22, 12] }, { oST: [27, 36] },
        "Bola aman di kiper. Siap membangun serangan lagi.", "Safe with the keeper. Ready to build again."),
    ],
  },
];

/** What each of us is there for, from the document. */
export const ROLE: Record<Us, Words> = {
  GK: ["Bantu mulai serangan dari belakang, dan maju menyapu bola di belakang bek.", "Help build from the back, and come out to sweep behind the defence."],
  LB: ["Jaga sisi kiri. Saat RB maju, kamu jadi bek ke-3 di belakang.", "Hold the left. When RB goes up, you are the third defender."],
  CB1: ["Jaga daerah kiri-tengah dan oper dengan aman.", "Guard the left of the middle and pass safely."],
  CB2: ["Dari kamu serangan ke sisi kanan dimulai.", "Attacks down the right start with you."],
  RB: ["Naik tinggi lewat kanan. Bola hilang? Lari balik.", "Overlap on the right. Ball lost? Run back."],
  CDM1: ["Poros tengah: pindahkan arah bola.", "The pivot: switch the play."],
  CDM2: ["Penghubung ke kanan. Bola hilang? Jaga ruang yang ditinggal RB.", "The link to the right. Ball lost? Cover the space RB left."],
  CM: ["Pantulkan bola di celah, lalu lari ke kotak penalti.", "Bounce it in the half-space, then run into the box."],
  LW: ["Tetap lebar di kiri, merapat ke tiang jauh saat umpan silang.", "Stay wide on the left, attack the far post on a cross."],
  RW: ["Tembus lewat kanan dan beri umpan ke depan gawang.", "Break through on the right and feed the front of goal."],
  ST: ["Selesaikan peluang, dan tekan bek lawan.", "Finish the chances and press their defenders."],
};

export const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (a: Spot, b: Spot, t: number): Spot => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Everybody on every key frame: who is not named stays. */
const tracks = new WeakMap<Scenario<string>, Record<Who, Spot>[]>();
function keysOf(scenario: Scenario<string>) {
  let keys = tracks.get(scenario);
  if (!keys) {
    const all: Record<string, Spot> = { ...BASE, ...PRESS };
    keys = scenario.steps.map((step) => {
      Object.assign(all, step.us, step.them);
      return { ...all } as Record<Who, Spot>;
    });
    tracks.set(scenario, keys);
  }
  return keys;
}

const isThem = (who: Who) => (THEM as readonly string[]).includes(who);
/** The ball lies a little in front of the foot, towards the goal its owner attacks. */
const feet = (who: Who, [x, y]: Spot): Spot => [x + (isThem(who) ? -1.8 : 1.8), y + 3.4];

export interface Pass { from: Who; to: Who | null; team: "us" | "them"; loft: boolean; stolen: boolean; start: Spot; end: Spot }
export interface Picture {
  us: Spot[];
  them: Spot[];
  ball: Spot;
  /** How high the ball is, 1 at the top of a lofted pass. */
  height: number;
  /** The step being shown. */
  step: number;
  pass: Pass | null;
  /** How far the ball of that pass has flown, 0 while it is still held. */
  travel: number;
  /** Runs of ours without the ball: from here to there. */
  runs: [Spot, Spot][];
  badge: "goal" | "lost" | null;
}

/** The whole pitch on one picture of a scenario. */
export function frameAt(scenario: Scenario<string>, frame: number): Picture {
  const { steps } = scenario;
  const keys = keysOf(scenario);
  const f = Math.max(0, Math.min(scenario.total, frame));
  const step = steps.findIndex((k) => k.frame >= f);
  const back = Math.max(0, step - 1);
  const span = steps[step].frame - steps[back].frame;
  const t = span ? (f - steps[back].frame) / span : 0;
  const place = (who: Who, at = t) => mix(keys[back][who], keys[step][who], ease(at));
  const [from, to] = [steps[back].ball, steps[step].ball];

  let ball: Spot;
  let pass: Pass | null = null;
  let travel = 0;
  if (typeof from !== "string") ball = mix(from, typeof to === "string" ? feet(to, place(to)) : to, ease(t));
  else if (from === to) ball = feet(from, place(from));
  else {
    // The ball stays with the passer for a moment, and then goes
    const release = typeof to === "string" ? 0.3 : 0.45;
    const start = feet(from, place(from, Math.min(t, release)));
    const end = typeof to === "string" ? feet(to, keys[step][to]) : to;
    travel = Math.max(0, (t - release) / (1 - release));
    ball = travel ? mix(start, end, ease(travel)) : start;
    pass = { from, to: typeof to === "string" ? to : null, team: isThem(from) ? "them" : "us", loft: !!steps[step].loft, stolen: !!steps[step].stolen, start, end };
  }

  const holders: unknown[] = [from, to];
  return {
    us: US.map((id) => place(id)),
    them: THEM.map((id) => place(id)),
    ball,
    height: pass?.loft ? Math.sin(Math.PI * travel) : 0,
    step,
    pass,
    travel,
    runs: US.flatMap((id): [Spot, Spot][] => {
      const [a, b] = [keys[back][id], keys[step][id]];
      return !holders.includes(id) && Math.hypot((b[0] - a[0]) * 1.05, (b[1] - a[1]) * 0.68) > 5 ? [[place(id), b]] : [];
    }),
    badge: scenario.key === "attack" && ball[0] >= 100.2 ? "goal" : scenario.key === "lost" && f >= steps[1].frame && f < 90 ? "lost" : null,
  };
}

export interface Clock { frame: number; rest: number }

/** Fixed steps of 1/30 second, however often the screen draws. */
export function advance({ frame, rest }: Clock, ms: number, speed: number, total: number): Clock {
  const time = rest + Math.min(ms, 250) * speed;
  const steps = Math.floor((time + 1e-6) / FRAME_MS);
  return { frame: (frame + steps) % (total + HOLD), rest: time - steps * FRAME_MS };
}

export const isTactic433 = (gameType: string | null, positions: MatchPosition[], strategy: string | null) =>
  gameType === "football" && matchFormation("football", positions) === "4-3-3 (Defend)" && cleanStrategy(strategy) === null;

/** Which player of the film stands at a place of the formation picture. */
export function tacticId(spots: { label: string; x: number }[], index: number): Us {
  const { label, x } = spots[index];
  const twins = spots.filter((p) => p.label === label);
  return (twins.length > 1 ? `${label}${twins.filter((p) => p.x < x).length + 1}` : label) as Us;
}
