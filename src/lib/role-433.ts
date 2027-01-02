// What one player does in 4-3-3 (Defend), as docs/PRD_PERAN_433.md tells it, in plain words,
// and short films of where that player goes. Pure data, no "@/" imports.
import { layoutTeam } from "./pitch-layout.ts";
import { sceneLines } from "./position-guide-text.ts";
import { BASE, frameAt, SCENARIOS, tacticId, THEM, US, type KeyStep, type Scenario, type Spot, type Us, type Words } from "./tactic-433.ts";
import type { MatchPosition } from "./team-split.ts";

export const GOLDEN: Words[] = [
  ["Boleh keluar posisi, asal mau capek balik. Selesai atau bola hilang? Sprint pulang, jangan jalan.", "You may leave your position if you are ready to run back. Done, or ball lost? Sprint home, do not walk."],
  ["Satu keluar, satu menahan. Rekan terdekat langsung menutup tempat yang kosong.", "One goes, one stays. The nearest teammate covers the empty place at once."],
];

export const TALK: Words[] = [
  ["Mau keluar posisi? Teriak pendek: \"Gua naik, cover!\"", "Leaving your position? Shout: \"Going up, cover me!\""],
  ["Bola hilang? Kejar paling lama 5 detik. Belum dapat, langsung sprint balik.", "Ball lost? Chase for 5 seconds at most. Not won? Sprint back."],
  ["Jangan berdua mengejar satu bola tanpa ada yang jaga di belakang.", "Never two of you on one ball with nobody holding behind."],
];

export interface Player {
  name: Words;
  zone: Words;
  has: Words;
  attack: Words;
  defend: Words;
  lost: Words;
  /** May this position be left, and on what condition. */
  leave: Words;
  /** The usual way of leaving it, as a caption. */
  goOut: Words;
  coveredBy: Words;
  /** Who helps the attack meanwhile. */
  support: Words;
  covers: Words;
  /** Where to run back to. */
  home: Words;
  shout: Words;
  out: Spot;
  cover: Partial<Record<Us, Spot>>;
}

const UP: Words = ["Gua naik, cover!", "Going up, cover me!"];

export const PLAYERS: Record<Us, Player> = {
  GK: {
    name: ["Kiper", "Goalkeeper"], zone: ["Depan gawang", "In front of goal"],
    has: ["Maju sedikit dari gawang, jadi tempat oper balik yang aman.", "Step off your line and be the safe pass back."],
    attack: ["Berdiri agak tinggi di garis kotak penalti, potong umpan jauh lawan.", "Stand high, near the edge of your box, and cut out their long balls."],
    defend: ["Atur barisan bek, jaga sudut gawang, dan teriaki siapa yang harus menutup celah.", "Organise the defence, guard the corners and call who closes the gap."],
    lost: ["Siap menyapu bola terobosan di belakang bek tengah.", "Be ready to sweep the ball behind the centre backs."],
    leave: ["Boleh, hanya untuk menyapu bola di luar kotak penalti. Setelah bola dibuang, sprint mundur ke gawang.", "Yes, only to sweep a loose ball outside the box. Once it is cleared, sprint back to goal."],
    goOut: ["Kamu keluar kotak menyapu bola terobosan.", "You come out of the box to sweep a through ball."],
    coveredBy: ["CB mundur menjaga garis gawang sampai bola aman.", "A centre back drops to the goal line until the ball is safe."],
    support: ["CB turun menjemput bola dari kamu.", "The centre backs drop to take the ball from you."],
    covers: ["Ruang di belakang LB, CB, dan RB saat mereka main tinggi.", "The space behind LB, CBs and RB when they play high."],
    home: ["depan gawang", "your goal"], shout: ["Gua keluar, cover!", "Coming out, cover me!"],
    out: [19, 77], cover: { CB1: [6, 44] },
  },
  LB: {
    name: ["Bek Kiri", "Left Back"], zone: ["Sisi kiri belakang", "Left side of the defence"],
    has: ["Saat kanan buntu, minta bola di kiri. Alirkan ke LW, atau balik ke CB kiri / CDM kiri.", "When the right is blocked, ask for the ball on the left. Send it to LW, or back to the left CB or CDM."],
    attack: ["Tahan di belakang bersama dua CB jadi 3 bek pengaman, karena RB dan RW sedang maju.", "Hold back with both CBs as three defenders, because RB and RW are forward."],
    defend: ["Jaga sisi kiri. Bola di kanan? Merapat ke tiang jauh untuk hadang umpan silang.", "Guard the left. Ball on the right? Tuck in to the far post against crosses."],
    lost: ["Langsung merapat ke tengah bersama dua CB sampai RB kembali.", "Tuck in at once with both CBs until RB is back."],
    leave: ["Boleh naik bantu LW saat serangan pindah ke kiri. Bola pindah ke kanan atau hilang, sprint balik.", "Yes, overlap to help LW when play moves left. Ball goes right or is lost, sprint back."],
    goOut: ["Kamu naik lewat kiri membantu LW.", "You overlap on the left to help LW."],
    coveredBy: ["CDM kiri geser menutup kiri belakang, CB kiri melebar sedikit.", "The left CDM slides to cover, the left CB moves a little wider."],
    support: ["LW siap tukar tempat, ke dalam atau ke luar.", "LW swaps with you, inside or outside."],
    covers: ["CB kiri saat RB maju, dan bantu LW di sisi kiri.", "The left CB when RB goes up, and LW on the left."],
    home: ["bek kiri", "left back"], shout: UP,
    out: [58, 11], cover: { CDM1: [26, 22], CB1: [19, 31] },
  },
  CB1: {
    name: ["Bek Tengah Kiri", "Left Centre Back"], zone: ["Tengah kiri belakang", "Left of the central defence"],
    has: ["Jadi tempat oper aman untuk memutar bola di belakang.", "Be the safe pass that moves the ball across the back."],
    attack: ["Jadi poros kiri dari 3 bek pengaman bersama LB dan CB kanan.", "Anchor the left of the back three with LB and the right CB."],
    defend: ["Jaga depan gawang sisi kiri, potong umpan silang. Jangan terpancing keluar tanpa ada yang menutup.", "Guard the left of the goal and cut crosses. Do not be drawn out without cover."],
    lost: ["Kawal striker lawan supaya tidak bebas menerima umpan terobosan.", "Stay with their striker so no through ball reaches him freely."],
    leave: ["Boleh maju memotong bola atau duel udara, asal langsung lari balik setelahnya.", "Yes, step up to intercept or head the ball, then run straight back."],
    goOut: ["Kamu maju memotong bola di tengah.", "You step into midfield to cut out the ball."],
    coveredBy: ["CDM kiri turun mengisi barisan bek, LB merapat ke tengah.", "The left CDM drops into the defence, LB tucks in."],
    support: ["CB kanan menjaga poros belakang.", "The right CB holds the middle."],
    covers: ["LB yang naik, dan belakang kiper saat kiper maju.", "LB when he goes up, and behind the keeper when he comes out."],
    home: ["tengah kiri belakang", "left centre back"], shout: UP,
    out: [42, 26], cover: { CDM1: [22, 47], LB: [22, 27] },
  },
  CB2: {
    name: ["Bek Tengah Kanan", "Right Centre Back"], zone: ["Tengah kanan belakang", "Right of the central defence"],
    has: ["Terima umpan pertama dari kiper. Serangan lewat kanan dimulai dari kamu.", "Take the keeper's first pass. Attacks down the right start with you."],
    attack: ["Maju sedikit, jaga peralihan di tengah kanan bersama CB kiri dan LB.", "Push up a little and guard the right of the middle with the left CB and LB."],
    defend: ["Jaga tengah kanan kotak penalti dan area tepat di depannya.", "Guard the right of the box and the area just in front of it."],
    lost: ["Tahan di tengah supaya lawan tidak menusuk lurus. Beri waktu RB dan CDM kanan menutup sisi.", "Hold the middle so they cannot go straight through. Buy time for RB and the right CDM."],
    leave: ["Boleh keluar menekan penyerang yang membelakangi gawang atau melebar ke kanan. Bahaya lewat, balik ke tengah.", "Yes, press a striker with his back to goal or go wide right. Danger over, get back."],
    goOut: ["Kamu keluar menekan penyerang di sisi kanan.", "You come out to press their forward on the right."],
    coveredBy: ["CDM kanan turun menutup tengah kanan, CB kiri geser ke tengah.", "The right CDM drops in, the left CB slides across."],
    support: ["CB kiri menjaga poros belakang.", "The left CB holds the middle."],
    covers: ["RB sebelum CDM kanan sampai, dan ruang di belakang CDM kanan.", "RB until the right CDM arrives, and behind the right CDM."],
    home: ["tengah kanan belakang", "right centre back"], shout: UP,
    out: [31, 74], cover: { CDM2: [21, 61], CB1: [19, 50] },
  },
  RB: {
    name: ["Bek Kanan", "Right Back"], zone: ["Sisi kanan belakang", "Right side of the defence"],
    has: ["Melebar supaya CDM kanan bisa mengoper. Depan buntu? Oper balik ke CDM kanan.", "Go wide so the right CDM can find you. Blocked ahead? Pass back to him."],
    attack: ["Kamu pemain paling sering naik: terima bola dari CDM kanan, oper ke CM, jaga lebar kanan.", "You go up the most: take it from the right CDM, pass to CM, keep the right side wide."],
    defend: ["Kunci sayap kanan. Bola di pinggir? Hadang berdua dengan RW.", "Lock the right side. Ball out wide? Double up with RW."],
    lost: ["Sprint balik secepat mungkin. Posisimu paling rawan kosong.", "Sprint back as fast as you can. Yours is the place most often left empty."],
    leave: ["Boleh, bahkan dianjurkan naik membantu RW dan CM. Syaratnya: bola lepas, langsung sprint pulang.", "Yes, you are meant to help RW and CM. On one condition: ball lost, sprint home."],
    goOut: ["Kamu naik tinggi lewat kanan.", "You overlap high on the right."],
    coveredBy: ["CDM kanan geser menutup tempatmu, CB kanan melebar, LB jadi bek ke-3.", "The right CDM covers your place, the right CB widens, LB makes three."],
    support: ["RW dan CM membentuk segitiga denganmu di kanan.", "RW and CM make a triangle with you on the right."],
    covers: ["RW saat menghadang berdua, dan beri jalan umpan saat RW masuk ke dalam.", "RW when doubling up, and offer a pass when RW cuts inside."],
    home: ["bek kanan", "right back"], shout: UP,
    out: [66, 92], cover: { CDM2: [27, 79], CB2: [20, 66], LB: [21, 25] },
  },
  CDM1: {
    name: ["Gelandang Bertahan Kiri", "Left Defensive Midfielder"], zone: ["Tengah kiri, depan bek", "Left of midfield, ahead of the defence"],
    has: ["Atur tempo dan pindahkan bola dari kanan ke kiri (RB → kamu → LB).", "Set the pace and switch the ball from right to left (RB → you → LB)."],
    attack: ["Jaga tengah tepat di belakang CM, cegah serangan balik lurus.", "Hold the middle just behind CM and stop a straight counter."],
    defend: ["Kunci depan kotak penalti sisi kiri bersama CDM kanan.", "Lock the left of the area in front of the box with the right CDM."],
    lost: ["Jadi satu-satunya jangkar di tengah saat CDM kanan menutup RB.", "Be the only anchor while the right CDM covers for RB."],
    leave: ["Boleh maju untuk tembak jarak jauh atau menekan gelandang lawan, asal segera balik ke depan bek.", "Yes, for a long shot or to press their midfielder, then straight back."],
    goOut: ["Kamu maju menekan gelandang lawan.", "You push up to press their midfielder."],
    coveredBy: ["CDM kanan geser jadi jangkar tunggal, CM turun membantu.", "The right CDM anchors alone, CM drops to help."],
    support: ["CM turun jadi tempat oper balik.", "CM drops to offer a pass back."],
    covers: ["LB saat naik, dan peran tengah CDM kanan saat ia menutup RB.", "LB when he goes up, and the middle when the right CDM covers RB."],
    home: ["depan CB kiri", "ahead of the left CB"], shout: UP,
    out: [60, 38], cover: { CDM2: [34, 50], CM: [42, 38] },
  },
  CDM2: {
    name: ["Gelandang Bertahan Kanan", "Right Defensive Midfielder"], zone: ["Tengah kanan, depan bek", "Right of midfield, ahead of the defence"],
    has: ["Hubungkan CDM kiri dengan RB. Kalau RB buntu, amankan bolanya.", "Link the left CDM with RB. If RB is stuck, keep the ball safe."],
    attack: ["Maju sedikit di belakang RB, CM, dan RW: jadi tempat oper balik dan penahan serangan balik.", "Sit just behind RB, CM and RW: the pass back and the guard against a counter."],
    defend: ["Kunci depan kotak sisi kanan, tutup celah dalam saat RB dan RW menekan di pinggir.", "Lock the right of the area in front of the box while RB and RW press wide."],
    lost: ["Kamu pelapis utama: langsung geser ke kanan menutup tempat RB sampai ia kembali.", "You are the main cover: slide right into RB's place until he is back."],
    leave: ["Boleh menusuk ke kanan atau depan kotak lawan, asal selalu balik ke poros kanan tengah.", "Yes, to the right or up to their box, but always come back."],
    goOut: ["Kamu menusuk ke sisi kanan.", "You break out to the right side."],
    coveredBy: ["CDM kiri geser ke tengah, CB kanan jaga belakangmu, CM turun kalau kamu jauh.", "The left CDM slides in, the right CB guards behind you, CM drops if you are far."],
    support: ["RB dan CM siap menerima umpan balik.", "RB and CM offer the return pass."],
    covers: ["RB saat ia maju (tugas utamamu), dan CM saat ia lari ke kotak.", "RB when he goes up (your main job), and CM when he runs into the box."],
    home: ["depan CB kanan", "ahead of the right CB"], shout: UP,
    out: [56, 78], cover: { CDM1: [34, 50], CB2: [22, 68], CM: [42, 62] },
  },
  CM: {
    name: ["Gelandang Tengah", "Central Midfielder"], zone: ["Poros tengah", "Centre of midfield"],
    has: ["Jemput bola di celah kanan: sambungkan RB ke RW, atau putar balik ke CDM kiri.", "Show in the right channel: link RB to RW, or turn back to the left CDM."],
    attack: ["Setelah mengoper ke RW, sprint masuk kotak penalti sebagai pelari kedua.", "After passing to RW, sprint into the box as the second runner."],
    defend: ["Turun sedikit di depan dua CDM, ganggu pengatur serangan lawan.", "Sit just ahead of both CDMs and bother their playmaker."],
    lost: ["Tekan balik 5 detik bersama RW dan ST. Gagal, segera lari ke tengah.", "Press for 5 seconds with RW and ST. No luck, run back to the middle."],
    leave: ["Boleh bebas sampai kotak penalti, asal kuat lari naik turun.", "Yes, roam as far as the box, if you can run both ways."],
    goOut: ["Kamu sprint masuk kotak penalti lawan.", "You sprint into their box."],
    coveredBy: ["Dua CDM menjaga tengah di belakangmu, LW merapat kalau lawan cepat.", "Both CDMs hold the middle, LW tucks in if they break fast."],
    support: ["ST dan RW menarik bek lawan.", "ST and RW pull their defenders."],
    covers: ["CDM yang keluar menekan, dan bantu RW / ST di depan.", "A CDM who goes to press, and RW / ST up front."],
    home: ["poros tengah", "the centre"], shout: UP,
    out: [86, 63], cover: { CDM1: [42, 40], CDM2: [42, 60] },
  },
  LW: {
    name: ["Sayap Kiri", "Left Winger"], zone: ["Sisi kiri depan", "Left side of the attack"],
    has: ["Tetap lebar untuk menerima pindah sisi dari LB atau CDM kiri. Tahan bola atau oper balik ke LB.", "Stay wide for the switch from LB or the left CDM. Keep it or give it back to LB."],
    attack: ["Serangan di kanan? Merapat ke tiang jauh untuk sambar bola liar atau umpan silang.", "Attack on the right? Get to the far post for the cross or the loose ball."],
    defend: ["Turun sejajar gelandang (jadi 4-5-1), tutup umpan ke sisi kanan lawan.", "Drop beside the midfield (4-5-1) and block the pass to their right side."],
    lost: ["Turun serong ke tengah, potong jalur pindah sisi lawan.", "Come back diagonally and cut off their switch of play."],
    leave: ["Boleh potong ke dalam atau ke tiang jauh, asal bola hilang langsung balik ke sayap.", "Yes, cut inside or to the far post, but get back wide when the ball is lost."],
    goOut: ["Kamu masuk ke tiang jauh.", "You move in to the far post."],
    coveredBy: ["LB naik mengisi lebar kiri, CDM kiri mengawal kiri tengah.", "LB gives the width on the left, the left CDM guards inside."],
    support: ["LB naik mengisi lebar kiri.", "LB comes up to give the width."],
    covers: ["Bantu LB menghadang berdua, dan jadi pelapis di tiang jauh saat ST dikawal ketat.", "Double up with LB, and wait at the far post when ST is tightly marked."],
    home: ["sayap kiri", "the left wing"], shout: ["Gua masuk, cover!", "Going in, cover me!"],
    out: [86, 36], cover: { LB: [56, 10], CDM1: [36, 27] },
  },
  RW: {
    name: ["Sayap Kanan", "Right Winger"], zone: ["Sisi kanan depan", "Right side of the attack"],
    has: ["Buka lebar di kanan, pancing bek kiri lawan keluar.", "Stay wide on the right and draw their left back out."],
    attack: ["Sprint maju menyambut umpan CM, lalu kirim umpan datar tajam ke ST.", "Sprint onto CM's pass, then drill it low to ST."],
    defend: ["Turun sejajar gelandang (4-5-1). Bola di kanan? Bantu RB hadang berdua.", "Drop beside the midfield (4-5-1). Ball on the right? Double up with RB."],
    lost: ["Tekan balik 5 detik supaya lawan tidak bisa oper ke depan, lalu sprint balik.", "Press for 5 seconds so they cannot play forward, then sprint back."],
    leave: ["Boleh potong ke dalam, asal mau capek balik membantu RB.", "Yes, cut inside, if you are ready to run back and help RB."],
    goOut: ["Kamu potong ke dalam, ke kotak penalti.", "You cut inside towards the box."],
    coveredBy: ["RB mengisi lebar kanan, CM mendekat jadi pilihan umpan.", "RB gives the width, CM comes closer for a pass."],
    support: ["RB naik mengisi lebar kanan.", "RB comes up to give the width."],
    covers: ["RB saat bertahan (tugas utamamu), dan ganggu awal serangan lawan di sisi itu.", "RB when defending (your main job), and disturb their build-up on that side."],
    home: ["sayap kanan", "the right wing"], shout: ["Gua masuk, cover!", "Going in, cover me!"],
    out: [82, 60], cover: { RB: [58, 90], CM: [56, 70] },
  },
  ST: {
    name: ["Penyerang Tengah", "Striker"], zone: ["Paling depan", "Up front"],
    has: ["Cari ruang di antara dua bek lawan. Bola dikirim ke depan? Pantulkan ke teman.", "Find space between their centre backs. Ball played up? Lay it off."],
    attack: ["Setelah CM mengoper ke RW, sprint ke depan gawang, terima umpan, tembak!", "Once CM passes to RW, sprint in front of goal, receive and shoot!"],
    defend: ["Berdiri di antara dua bek lawan, tekan pelan dan giring bola ke pinggir.", "Stand between their centre backs, press gently and steer the ball wide."],
    lost: ["Dalam 5 detik, tutup umpan balik ke bek lawan atau tekan bersama CM dan RW.", "Within 5 seconds, block the pass back or press with CM and RW."],
    leave: ["Boleh turun jemput bola atau melebar, asal balik ke kotak saat bola mau dikirim.", "Yes, drop deep or drift wide, but be back in the box when the cross comes."],
    goOut: ["Kamu turun menjemput bola.", "You drop deep to get the ball."],
    coveredBy: ["CM lari mengisi ujung depan, LW dan RW merapat.", "CM runs into the front, LW and RW tuck in."],
    support: ["CM sprint mengisi kotak penalti.", "CM sprints into the box."],
    covers: ["Kamu lapis pertama pertahanan, supaya CM dan dua CDM tidak mudah ditembus.", "You are the first line of defence, shielding CM and both CDMs."],
    home: ["depan gawang lawan", "in front of their goal"], shout: ["Gua turun, cover!", "Dropping, cover me!"],
    out: [55, 40], cover: { CM: [77, 53], LW: [73, 30], RW: [73, 70] },
  },
};

export type SceneName = "has" | "up" | "guard" | "lose" | "out" | "forgot";
export type RoleScene = Scenario<SceneName>;
export const SCENE_TITLES: Record<SceneName, Words> = {
  has: ["Menguasai Bola", "In possession"], up: ["Menyerang", "Attacking"], guard: ["Bertahan", "Defending"],
  lose: ["Bola Hilang", "Ball lost"], out: ["Keluar posisi", "Leaving it"], forgot: ["Lupa balik", "Not coming back"],
};

type Shape = Record<Us, Spot>;
const SHAPES: Record<"has" | "up" | "guard" | "lose", Shape> = {
  has: { GK: [13, 50], LB: [30, 9], CB1: [20, 30], CB2: [20, 70], RB: [36, 92], CDM1: [36, 40], CDM2: [35, 63], CM: [52, 62], LW: [62, 8], RW: [67, 92], ST: [76, 50] },
  up: { GK: [16, 50], LB: [31, 20], CB1: [30, 40], CB2: [29, 61], RB: [69, 91], CDM1: [50, 40], CDM2: [55, 66], CM: [86, 58], LW: [87, 33], RW: [83, 85], ST: [90, 47] },
  guard: { GK: [8, 50], LB: [24, 22], CB1: [21, 40], CB2: [21, 60], RB: [24, 80], CDM1: [31, 40], CDM2: [31, 60], CM: [41, 50], LW: [39, 14], RW: [39, 86], ST: [58, 50] },
  lose: { GK: [12, 50], LB: [25, 32], CB1: [23, 45], CB2: [24, 62], RB: [46, 91], CDM1: [40, 47], CDM2: [37, 80], CM: [62, 66], LW: [49, 29], RW: [66, 82], ST: [68, 58] },
};
/** Who passes to whom first, so that the ball reaches the player being shown. */
const FEEDER: Record<Us, Us> = { GK: "CB2", LB: "CB1", CB1: "GK", CB2: "GK", RB: "CDM2", CDM1: "CDM2", CDM2: "CDM1", CM: "CDM2", LW: "LB", RW: "CM", ST: "CM" };

type Them = (typeof THEM)[number];
type Foes = Record<Them, Spot>;
const foesFrom = (scenario: number, frame: number) =>
  Object.fromEntries(frameAt(SCENARIOS[scenario], frame).them.map((p, i) => [THEM[i], p])) as Foes;
const PRESS = foesFrom(0, 0);
const FOES = { has: foesFrom(1, 100), up: foesFrom(0, 214), guard: foesFrom(3, 44), lose: foesFrom(2, 72) };

// In metres, as the pitch is drawn
const gap = (a: Spot, b: Spot) => Math.hypot((a[0] - b[0]) * 1.05, (a[1] - b[1]) * 0.68);
const keep = (n: number) => Math.max(0.5, Math.min(99.5, n));
type Line = [Spot, Spot];
/** The straight runs from one shape to the next; who is not named stays. */
const runs = (from: Shape, to: Partial<Shape> = {}): Line[] => US.map((id) => [from[id], to[id] ?? from[id]]);
/** The opponents, moved just enough to stay out of our runs and out of the way of passes. */
function clear(foes: Foes, lines: Line[]): Foes {
  const out = { ...foes };
  const away = (p: Spot, from: Spot, need: number): Spot => {
    const d = gap(p, from);
    if (d >= need) return p;
    const [x, y] = d < 0.1 ? [1, 0] : [(p[0] - from[0]) * 1.05 / d, (p[1] - from[1]) * 0.68 / d];
    return [keep(from[0] + (x * need) / 1.05), keep(from[1] + (y * need) / 0.68)];
  };
  for (let round = 0; round < 40; round++) for (const id of THEM) {
    let p = out[id];
    for (const [a, b] of lines) {
      const [dx, dy] = [(b[0] - a[0]) * 1.05, (b[1] - a[1]) * 0.68];
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * 1.05 * dx + (p[1] - a[1]) * 0.68 * dy) / (dx * dx + dy * dy || 1)));
      p = away(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], 5.5);
    }
    for (const other of THEM) if (other !== id) p = away(p, out[other], 5);
    out[id] = p;
  }
  return out;
}
/** Opponents are never quite still: a small step, towards the side of the ball. */
const drift = (foes: Foes, side: number, lines: Line[]) =>
  clear(Object.fromEntries(THEM.map((id) => [id, id === "oGK" ? foes[id] : [keep(foes[id][0] - 1.5), keep(foes[id][1] + side * 2)]])) as Foes, lines);
const nearest = (foes: Foes, to: Spot) => THEM.filter((id) => id !== "oGK").reduce((best, id) => (gap(foes[id], to) < gap(foes[best], to) ? id : best), "oST" as Them);
const feet = ([x, y]: Spot): Spot => [x + 1.8, y + 3.4];

const key = (frame: number, ball: KeyStep["ball"], us: Partial<Shape>, them: Partial<Foes>, words: Words, more: Pick<KeyStep, "stolen" | "mark" | "loft"> = {}): KeyStep =>
  ({ frame, ball, us, them, text: words, ...more });
const scene = (name: SceneName, steps: KeyStep[]): RoleScene =>
  ({ key: name, title: SCENE_TITLES[name], total: steps[steps.length - 1].frame, steps });

function situation(me: Us, name: "has" | "up" | "guard" | "lose", words: Words): RoleScene {
  const shape = SHAPES[name];
  const from: Us = name === "lose" ? "CM" : FEEDER[me];
  const lines = runs(BASE, shape);
  if (name === "has" || name === "up") lines.push([feet(BASE[from]), feet(shape[me])], [feet(shape[from]), feet(shape[me])]);
  const before = clear(FOES[name], lines);
  const after = drift(before, shape[me][1] > 50 ? 1 : -1, lines);
  if (name === "guard") {
    const holder = nearest(after, shape[me]);
    return scene(name, [key(0, holder, BASE, before, words), key(15, holder, {}, {}, words), key(110, holder, shape, after, words), key(160, holder, {}, {}, words)]);
  }
  if (name === "lose") {
    const thief = nearest(before, BASE.CM);
    return scene(name, [
      key(0, from, BASE, before, words), key(20, from, {}, {}, words),
      key(60, thief, {}, {}, words, { stolen: true }), key(140, thief, shape, after, words), key(180, thief, {}, {}, words),
    ]);
  }
  return scene(name, [key(0, from, BASE, before, words), key(15, from, {}, {}, words), key(120, me, shape, after, words), key(160, me, {}, {}, words)]);
}

function leaving(me: Us): RoleScene {
  const p = PLAYERS[me];
  const from = FEEDER[me];
  const gone = { ...BASE, [me]: p.out };
  const lines: Line[] = [...runs(BASE, { [me]: p.out }), ...runs(gone, p.cover), [feet(BASE[from]), feet(p.out)]];
  const foes = clear(PRESS, lines);
  const thief = nearest(foes, p.out);
  const say = (id: string, en: string): Words => [id, en];
  const first = say(`${p.goOut[0]} Teriak: "${p.shout[0]}"`, `${p.goOut[1]} Shout: "${p.shout[1]}"`);
  const back = say(`Selesai atau bola hilang? Sprint balik ke ${p.home[0]}. Rekanmu kembali ke tempatnya.`, `Done or ball lost? Sprint back to ${p.home[1]}. Your cover returns too.`);
  return scene("out", [
    key(0, from, BASE, foes, first), key(20, from, {}, {}, first),
    key(100, me, { [me]: p.out }, {}, first), key(130, me, {}, {}, first),
    key(200, me, p.cover, {}, p.coveredBy), key(235, me, {}, {}, p.coveredBy),
    key(255, thief, {}, {}, back, { stolen: true }), key(335, thief, BASE, {}, back), key(365, thief, {}, {}, back),
  ]);
}

/** Which of the old warnings belongs to a position. */
const WARNING: Record<Us, string> = { GK: "kiper", LB: "bekSayap", CB1: "bekTengah", CB2: "bekTengah", RB: "bekSayap", CDM1: "gelandangBertahan", CDM2: "gelandangBertahan", CM: "gelandangTengah", LW: "sayap", RW: "sayap", ST: "striker" };

function forgetting(me: Us): RoleScene {
  const p = PLAYERS[me];
  const from = FEEDER[me];
  const gone = { ...BASE, [me]: p.out };
  const foes = clear(PRESS, [...runs(BASE, { [me]: p.out }), ...runs(gone), [feet(BASE[from]), feet(p.out)]]);
  const thief = nearest(foes, BASE[me]);
  const there = foes[thief];
  // Where he walks into: the place nobody is holding
  const empty: Spot = [BASE[me][0], BASE[me][1]];
  const id = sceneLines(WARNING[me], "mistake", "id");
  const en = sceneLines(WARNING[me], "mistake", "en");
  const words = id.map((text, i): Words => [text, en[i]]);
  const conceded = words.length === 7 || (words.length === 6 && me === "GK");
  const [stray, ...rest] = words;
  const safe = rest.pop()!, right = rest.pop()!, again = rest.pop()!;
  const goal = conceded ? rest.pop()! : null;
  const punished = rest.pop()!;
  const cut = rest.pop();
  // A shot lifted over whoever is in front
  const corner: Spot = [-0.8, BASE[me][1] > 50 ? 55 : 45];
  const steps = [key(0, from, BASE, foes, stray), key(10, from, {}, {}, stray), key(95, from, { [me]: p.out }, {}, stray), key(120, from, {}, {}, stray)];
  let f = 120;
  const add = (frames: number, ball: KeyStep["ball"], us: Partial<Shape>, them: Partial<Foes>, text: Words, more: Pick<KeyStep, "stolen" | "mark" | "loft"> = {}) =>
    steps.push(key((f += frames), ball, us, them, text, more));
  if (cut) { add(40, thief, {}, {}, cut, { stolen: true }); add(25, thief, {}, {}, cut); }
  add(70, thief, {}, { [thief]: empty }, punished, { mark: "empty", stolen: !cut });
  add(30, thief, {}, {}, punished, { mark: "empty" });
  if (goal) { add(35, corner, {}, {}, goal, { mark: "empty", loft: true }); add(35, corner, {}, {}, goal, { mark: "empty" }); }
  add(40, thief, {}, { [thief]: there }, again);
  add(20, thief, {}, {}, again);
  add(80, thief, { [me]: BASE[me] }, {}, right);
  add(20, thief, {}, {}, right);
  add(30, me, {}, {}, safe, { stolen: true });
  add(30, me, {}, {}, safe);
  return scene("forgot", steps);
}

/** The six films of one position. */
export function roleScenes(me: Us): RoleScene[] {
  const p = PLAYERS[me];
  return [situation(me, "has", p.has), situation(me, "up", p.attack), situation(me, "guard", p.defend), situation(me, "lose", p.lost), leaving(me), forgetting(me)];
}

/** The player of the films for a position, at `place` in the formation picture when that is known. */
export function playerOf(positions: MatchPosition[], positionId: string, gameType: string | null, place?: number): Us | undefined {
  const mark = " ";
  const spots = layoutTeam(positions, place === undefined || place < 0 ? [{ name: mark, assignedPosition: positionId }] : [], gameType).spots;
  const index = place === undefined || place < 0 ? spots.findIndex((s) => s.name === mark) : place;
  const id = spots[index] && tacticId(spots, index);
  return id && (US as readonly string[]).includes(id) ? id : undefined;
}
