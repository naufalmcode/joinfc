// What every position does, in Indonesian and English: one short sentence for
// each movement on the board. Pure data, no "@/" imports, so the tests can load
// this file directly. {from}, {to} and {fill} become the names of teammates.

export const SCENES = ["area", "defend", "attack", "cover", "mistake"] as const;
export type SceneKey = (typeof SCENES)[number];
type Lang = "id" | "en";
/** Indonesian, English. */
type Line = readonly [string, string];

interface RoleText {
  area: Line;
  /** What to do when the opponent comes with the ball. */
  defend: Line;
  attack: readonly Line[];
  /** When leaving the area is fine. Left out where it never is. */
  cover?: Line;
  stray: Line;
  punished: Line;
}

const BEK: RoleText = {
  area: ["Area kamu: dari depan gawang sendiri sampai garis tengah.", "Your area: from the front of your own goal to the halfway line."],
  defend: ["Berdiri di antara lawan dan gawang. Tahan dulu, jangan asal terjang.", "Stand between the opponent and the goal. Hold them up, do not dive in."],
  attack: [
    ["{from} pegang bola. Buka badan dan minta bola.", "{from} has the ball. Open up and ask for it."],
    ["Terima bola, lalu lihat ke depan dulu.", "Receive the ball, then look forward first."],
    ["Oper ke {to} yang kosong.", "Pass to {to}, who is free."],
    ["Maju sedikit saja. Tetap di belakang bola untuk jaga-jaga.", "Step up only a little. Stay behind the ball just in case."],
  ],
  cover: ["Mau maju bantu serangan? Teriak dulu: \"Naik!\"", "Want to join the attack? Shout first: \"Going up!\""],
  stray: ["Kamu ikut maju, tapi tidak ada yang menutup tempatmu.", "You went forward and nobody covers your place."],
  punished: ["Bola hilang. Striker lawan sendirian di depan gawangmu.", "The ball is lost. Their striker is alone in front of your goal."],
};

const TENGAH: RoleText = {
  area: ["Area kamu: bagian tengah, penghubung bek dan penyerang.", "Your area: the middle, linking defence and attack."],
  defend: ["Turun dan tutup jalan lewat tengah.", "Drop back and close the way through the middle."],
  attack: [
    ["{from} pegang bola. Mendekat dan minta bola.", "{from} has the ball. Come closer and ask for it."],
    ["Lihat kanan kiri sebelum terima bola.", "Look left and right before you receive it."],
    ["Oper ke {to} yang kosong.", "Pass to {to}, who is free."],
    ["Ikut maju mendukung, siap terima bola lagi.", "Move up in support, ready to get the ball back."],
  ],
  cover: ["Mau masuk ke depan gawang lawan? Lihat dulu siapa yang jaga tengah.", "Want to run into their box? First see who holds the middle."],
  stray: ["Kamu terlalu maju dan melebar. Bagian tengah kosong.", "You went too far up and wide. The middle is empty."],
  punished: ["Bola hilang. Lawan leluasa lewat tengah.", "The ball is lost. They walk through the middle."],
};

const SAYAP: RoleText = {
  area: ["Area kamu: sisi pinggir, dari tengah sampai depan.", "Your area: the side, from midfield to the front."],
  defend: ["Turun bantu bek di sisimu. Jangan menunggu saja di depan.", "Drop back to help the defender on your side. Do not just wait up front."],
  attack: [
    ["Berdiri melebar di pinggir, terima bola dari {from}.", "Stay wide on the side and receive the ball from {from}."],
    ["Bawa bola maju lewat pinggir.", "Carry the ball forward along the side."],
    ["Umpan ke depan gawang, ke {to}.", "Cross in front of the goal to {to}."],
    ["{to} tinggal menembak. Gol!", "{to} only has to shoot. Goal!"],
  ],
  cover: ["Mau masuk ke tengah? Pastikan ada yang jaga sisimu.", "Want to move inside? Make sure somebody holds your side."],
  stray: ["Kamu masuk ke tengah. Sisi kamu kosong.", "You moved into the middle. Your side is empty."],
  punished: ["Bola hilang. Lawan maju lewat sisi kosong, bek kamu dikeroyok.", "The ball is lost. They come down the empty side and your defender is outnumbered."],
};

const ROLES: Record<string, RoleText> = {
  kiper: {
    area: ["Area kamu: kotak di depan gawang.", "Your area: the box in front of the goal."],
    defend: ["Bola pindah, kamu ikut geser. Selalu di antara bola dan tengah gawang.", "The ball moves, so you move. Always between the ball and the middle of the goal."],
    attack: [
      ["Bola di tanganmu. Lihat dulu siapa yang kosong.", "You have the ball. First see who is free."],
      ["Oper pendek ke {to}. Jangan asal tendang.", "Short pass to {to}. Do not just kick it away."],
      ["Maju sedikit di dalam kotak, siap terima bola kalau teman buntu.", "Step up inside the box, ready for a back pass when a teammate is stuck."],
    ],
    stray: ["Kamu maju meninggalkan gawang.", "You left your goal and went forward."],
    punished: ["Bola direbut lawan, dan gawangmu kosong.", "They win the ball, and your goal is empty."],
  },
  bek: BEK,
  bekTengah: BEK,
  bekSayap: {
    area: ["Area kamu: sisi pinggir di belakang, sampai garis tengah.", "Your area: your side of the defence, up to the halfway line."],
    defend: ["Jaga sayap lawan. Tutup jalannya supaya tidak bisa mengumpan.", "Mark their winger. Block the way so they cannot cross."],
    attack: [
      ["{from} pegang bola. Melebar ke pinggir dan minta bola.", "{from} has the ball. Go wide and ask for it."],
      ["Terima bola di pinggir.", "Receive the ball on the side."],
      ["Oper ke {to} di depanmu.", "Pass to {to} ahead of you."],
      ["Dukung dari belakang, jadi tempat oper balik.", "Support from behind, so they can pass back to you."],
    ],
    cover: ["Boleh bantu serangan, tapi bergantian dengan sisi seberang. Teriak: \"Naik!\"", "You may join the attack, taking turns with the other side. Shout: \"Going up!\""],
    stray: ["Kamu naik sampai ujung, tapi tidak ada yang menutup sisimu.", "You ran to the far end and nobody covers your side."],
    punished: ["Bola hilang. Sayap lawan berlari bebas di sisi yang kamu tinggalkan.", "The ball is lost. Their winger runs free on the side you left."],
  },
  wingBack: {
    area: ["Area kamu: satu sisi penuh, dari belakang sampai depan. Siap banyak lari!", "Your area: the whole side, from back to front. Be ready to run a lot!"],
    defend: ["Turun sejajar bek dan jaga sayap lawan.", "Drop level with the defenders and mark their winger."],
    attack: [
      ["Melebar di pinggir, terima bola dari {from}.", "Go wide and receive the ball from {from}."],
      ["Lari maju lewat pinggir. Ini memang tugasmu.", "Run forward along the side. This is your job."],
      ["Umpan ke depan gawang, ke {to}.", "Cross in front of the goal to {to}."],
      ["{to} menembak. Gol! Habis ini langsung turun.", "{to} shoots. Goal! Now head straight back."],
    ],
    cover: ["Mau naik sampai ujung? Sisi seberang harus tinggal di belakang.", "Going all the way up? The other side must stay back."],
    stray: ["Kamu di ujung depan dan tidak turun lagi.", "You are at the far end and do not come back."],
    punished: ["Bola hilang. Seluruh sisimu kosong, lawan lewat situ.", "The ball is lost. Your whole side is empty and they come through."],
  },
  gelandangBertahan: {
    area: ["Area kamu: di depan bek, sampai sedikit lewat garis tengah.", "Your area: in front of the defenders, up to just past halfway."],
    defend: ["Jadi tameng di depan bek. Hadang sebelum lawan sampai ke bek.", "Be the shield. Stop them before they reach your defenders."],
    attack: [
      ["{from} pegang bola. Mendekat dan minta bola.", "{from} has the ball. Come closer and ask for it."],
      ["Terima bola, main tenang.", "Receive the ball and stay calm."],
      ["Oper aman ke {to}.", "Play a safe pass to {to}."],
      ["Jangan ikut maju. Tetap di belakang bola, jaga bek.", "Do not follow. Stay behind the ball and guard the defence."],
    ],
    cover: ["Mau ikut maju? Minta teman jaga depan bek dulu.", "Want to go forward? First ask a teammate to guard the defence."],
    stray: ["Kamu ikut maju sampai depan. Bek kamu tanpa tameng.", "You went all the way up. Your defenders have no shield."],
    punished: ["Bola hilang. Lawan langsung berhadapan dengan bekmu.", "The ball is lost. They run straight at your defenders."],
  },
  tengah: TENGAH,
  gelandangTengah: TENGAH,
  gelandangSerang: {
    area: ["Area kamu: di belakang striker, di daerah lawan.", "Your area: behind the striker, in their half."],
    defend: ["Ganggu lawan yang membawa bola supaya susah mengoper.", "Bother whoever has the ball so passing is hard."],
    attack: [
      ["Cari tempat kosong di antara lawan, minta bola dari {from}.", "Find a gap between opponents and ask {from} for the ball."],
      ["Terima bola dan langsung menghadap gawang.", "Receive the ball and turn to the goal at once."],
      ["Oper terobosan ke {to} yang berlari.", "Play it through to {to}, who is running."],
      ["{to} menembak. Gol! Kamu ikut maju untuk bola pantul.", "{to} shoots. Goal! You follow up for a rebound."],
    ],
    cover: ["Mau turun menjemput bola? Teman harus mengisi depan.", "Dropping deep for the ball? A teammate must fill the front."],
    stray: ["Kamu turun sampai ke daerah bek. Di belakang striker kosong.", "You dropped as far as your defenders. Nobody is behind the striker."],
    punished: ["Striker sendirian. Bola direbut dan lawan bebas mengatur serangan.", "Your striker is alone. They win the ball and build up freely."],
  },
  sayap: SAYAP,
  gelandangSayap: {
    ...SAYAP,
    area: ["Area kamu: sisi pinggir. Bantu bertahan dan menyerang.", "Your area: the side. You help both defence and attack."],
    defend: ["Turun sampai dekat bek, tutup sisi pinggir bersama.", "Drop back close to the defenders and close the side together."],
  },
  striker: {
    area: ["Area kamu: bagian depan, dekat gawang lawan.", "Your area: up front, close to their goal."],
    defend: ["Tekan bek lawan yang pegang bola. Kamu orang pertama yang bertahan.", "Press the defender with the ball. You are the first to defend."],
    attack: [
      ["{from} pegang bola. Jangan diam di dekat bek lawan.", "{from} has the ball. Do not stand still beside a defender."],
      ["Lari ke ruang kosong sambil minta bola.", "Run into space and ask for the ball."],
      ["Terima bola di depan gawang.", "Receive the ball in front of the goal."],
      ["Tembak! Gol!", "Shoot! Goal!"],
    ],
    cover: ["Mau turun menjemput bola? Teman harus mengisi depan.", "Dropping deep for the ball? A teammate must fill the front."],
    stray: ["Kamu turun terlalu jauh. Di depan tidak ada siapa-siapa.", "You dropped too deep. Nobody is up front."],
    punished: ["Teman tidak punya tujuan oper. Bola direbut bek lawan.", "Your team has nobody to pass to. Their defender wins the ball."],
  },
  penyerangTengah: {
    area: ["Area kamu: depan gawang lawan, dan sedikit turun untuk jadi tempat oper.", "Your area: in front of their goal, dropping a little to offer a pass."],
    defend: ["Tekan bek lawan yang pegang bola. Kamu orang pertama yang bertahan.", "Press the defender with the ball. You are the first to defend."],
    attack: [
      ["Turun sedikit, terima bola dari {from}.", "Drop a little and receive the ball from {from}."],
      ["Tahan sebentar, oper ke {to} yang datang.", "Hold it for a moment, then pass to {to} arriving."],
      ["Balik badan, lari ke depan gawang.", "Turn and run in front of the goal."],
      ["Terima lagi dan tembak. Gol!", "Get it back and shoot. Goal!"],
    ],
    cover: ["Mau turun lebih jauh? Teman harus mengisi depan.", "Dropping deeper? A teammate must fill the front."],
    stray: ["Kamu turun terlalu jauh. Di depan tidak ada siapa-siapa.", "You dropped too deep. Nobody is up front."],
    punished: ["Teman tidak punya tujuan oper. Bola direbut bek lawan.", "Your team has nobody to pass to. Their defender wins the ball."],
  },
  // Futsal: "attack" shows the rotation
  pemain: {
    area: ["Ini tempat kamu mulai. Di futsal, semua tempat terus berputar.", "This is where you start. In futsal all places keep rotating."],
    defend: ["Semua turun. Masing-masing jaga satu lawan terdekat.", "Everybody drops back. Each marks the nearest opponent."],
    attack: [
      ["Bola di kakimu. Lihat teman terdekat.", "You have the ball. Look at the nearest teammate."],
      ["Oper ke teman.", "Pass to your teammate."],
      ["Habis mengoper langsung pindah. Teman mengisi tempatmu.", "After the pass, move at once. A teammate fills your place."],
      ["Terus berputar, jadi tidak ada tempat yang kosong.", "Keep rotating, so that no place is ever empty."],
    ],
    stray: ["Kamu pindah, tapi tidak ada yang mengisi tempatmu.", "You moved, but nobody filled your place."],
    punished: ["Bola hilang. Lawan masuk lewat tempat yang kosong.", "The ball is lost. They come in through the empty place."],
  },
  // Positions the admin made up
  lainnya: {
    area: ["Area kamu: sekitar tempat ini. Tanyakan tugas khususnya ke admin.", "Your area: around this spot. Ask the admin for your special tasks."],
    defend: ["Turun bantu teman dan hadang lawan terdekat.", "Drop back to help and stop the nearest opponent."],
    attack: [
      ["{from} pegang bola. Cari tempat kosong dan minta bola.", "{from} has the ball. Find space and ask for it."],
      ["Terima bola, lihat ke depan.", "Receive the ball and look forward."],
      ["Oper ke {to} yang kosong.", "Pass to {to}, who is free."],
      ["Bantu dari dekat, jangan jauh dari area kamu.", "Support from close by, not far from your area."],
    ],
    stray: ["Kamu terlalu jauh dari area kamu.", "You are too far from your area."],
    punished: ["Bola hilang. Lawan memakai ruang yang kamu tinggalkan.", "The ball is lost. They use the space you left."],
  },
};

const REACH: readonly Line[] = [
  ["Boleh maju sampai batas depan kotak.", "You may go up to the front edge of the box."],
  ["Boleh turun sampai batas belakang kotak.", "You may drop to the back edge of the box."],
];
const COURT: readonly Line[] = [
  ["Bola pindah ke satu sisi? Ikut geser sedikit ke sana.", "The ball goes to one side? Shift a little that way."],
  ["Jaga jarak dengan teman, jangan menumpuk di satu tempat.", "Keep your distance from teammates, do not crowd one place."],
];
const COMES: Line = ["Lawan datang membawa bola.", "An opponent comes with the ball."];
const SHOOTS: Line = ["Lawan pegang bola di depan gawangmu.", "An opponent has the ball in front of your goal."];
const WON: Line = ["Bola berhasil direbut!", "You won the ball!"];
const SAVED: Line = ["Lawan menembak. Kamu sudah di jalurnya, bola ditangkap!", "They shoot. You are already in the way and catch it!"];
const COVERED: Line = ["Kamu keluar area, {fill} geser menutup tempatmu. Aman.", "You leave your area and {fill} moves over to cover. Safe."];
const RETURN: Line = ["Bola hilang? Langsung lari balik, {fill} kembali ke tempatnya.", "Ball lost? Run straight back, and {fill} returns too."];
const CUT: Line = ["Operan dipotong lawan. Bola hilang!", "The pass is cut out. The ball is lost!"];
const AGAIN: Line = ["Kita ulang dari saat bola hilang.", "Once more, from the moment the ball is lost."];
const CONCEDED: Line = ["Gol untuk lawan.", "They score."];
const BACK: Line = ["Yang benar: begitu bola hilang, langsung lari balik walaupun capek!", "The right way: once the ball is lost, run straight back, even if you are tired!"];
const SAFE: Line = ["Posisi aman. Ingat: keluar posisi? Harus rela capek balik!", "Safe again. Remember: out of position? Be ready to run all the way back!"];
const FUTSAL_SAFE: Line = ["Ingat: kalau pindah, pastikan tempatmu ada yang isi. Kalau tidak, harus rela capek balik!", "Remember: when you move, make sure somebody fills your place. If not, be ready to run back!"];

/** Roles whose empty place leads straight to a goal against us. */
const CONCEDES = ["kiper", "bek", "bekTengah", "bekSayap", "wingBack", "gelandangBertahan", "tengah", "gelandangTengah", "pemain"];
export const concedes = (role: string) => CONCEDES.includes(role);

/** Roles whose mistake is that a pass forward finds nobody, so it is cut out right in the empty place. */
export const cutsOut = (role: string) => ["striker", "penyerangTengah", "gelandangSerang"].includes(role);

export const hasRoleText = (role: string | undefined): role is string => role !== undefined && role in ROLES;

/** One sentence per step; the board has exactly as many steps. */
export function sceneLines(role: string, scene: SceneKey, lang: Lang): string[] {
  const text = ROLES[role] ?? ROLES.lainnya;
  const lines: Record<SceneKey, readonly Line[]> = {
    area: role === "pemain" ? [text.area, ...COURT] : [text.area, ...REACH],
    defend: role === "kiper" ? [SHOOTS, text.defend, SAVED] : [COMES, text.defend, WON],
    attack: text.attack,
    cover: text.cover ? [text.cover, COVERED, RETURN] : [],
    mistake: [text.stray, ...(cutsOut(role) ? [] : [CUT]), text.punished, ...(concedes(role) ? [CONCEDED] : []), AGAIN, BACK, role === "pemain" ? FUTSAL_SAFE : SAFE],
  };
  return lines[scene].map((line) => line[lang === "id" ? 0 : 1]);
}
