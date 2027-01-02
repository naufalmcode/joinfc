// Styles of play for a whole team, animated from the places of its formation.
// Pure functions only, no "@/" imports, so the tests can load this file.
import { roleOf } from "./formations.ts";
import { apart, arrange, atFeet, IN_GOAL, keeperOf, NORMAL, opponentHome, type Frame, type Shape } from "./match-engine.ts";
import { layoutTeam } from "./pitch-layout.ts";
import type { Point, Step } from "./position-guide.ts";
import { strategyTips, type Tip } from "./strategy-guide.ts";
import type { MatchPosition } from "./team-split.ts";

/** The club's own tactics first, then the styles known from Football Manager. */
const FUTSAL_STYLES = ["rotation", "pivot", "fullpress", "lowblock", "powerplay"] as const;
export const STRATEGIES = ["joinfc", "control", "gegenpress", "tiki", "vertical", "wing", "route", "fluid", "direct", "catenaccio", "park", ...FUTSAL_STYLES] as const;
export type Strategy = (typeof STRATEGIES)[number];
type Lang = "id" | "en";
/** Indonesian, English. */
type Line = readonly [string, string];

/** A known strategy, or null for the club's own. */
export const cleanStrategy = (value: unknown): Strategy | null => STRATEGIES.find((s) => s === value && s !== "joinfc") ?? null;

/** Which kind of player; the nearest one who fits is taken, so that it works for every formation. */
type Pick = "passer" | "keeper" | "back" | "side" | "mid" | "wing" | "front" | "any";
interface Play {
  /** Who gets the ball; "same" carries it on, "foe" is an opponent. */
  who: Pick | "same" | "foe";
  at: Point;
  text: Line;
  runs?: [Pick, Point][];
  /** How many close in on the opponent with the ball. */
  press?: number;
  goal?: boolean;
  zone?: Step["zone"];
  sign?: string;
  /** Only where offside exists. */
  football?: boolean;
}
interface Phases { hold: Play[]; attack: Play[]; lost: Play[]; defend: Play[] }
interface Style extends Phases { name: string | Line; about: Line; shape: Shape }

type Extra = Omit<Play, "who" | "at" | "text">;
const to = (who: Pick | "same", x: number, y: number, id: string, en: string, extra: Extra = {}): Play => ({ who, at: [x, y], text: [id, en], ...extra });
const foe = (x: number, y: number, id: string, en: string, extra: Extra = {}): Play => ({ who: "foe", at: [x, y], text: [id, en], ...extra });
const danger: Extra = { zone: "danger" };
const safe: Extra = { zone: "safe" };

/** The club's own rules, played by the whole team. */
const OWN: Phases = {
  hold: [
    to("back", 0.38, 0.3, "Yang pegang bola angkat kepala, cari teman yang kosong.", "Whoever has the ball looks up for a teammate who is free."),
    to("back", 0.62, 0.3, "Yang lain cari ruang kosong supaya gampang dioper.", "The others find free space so that it is easy to pass to them."),
    to("mid", 0.6, 0.45, "Utamakan umpan pendek. Lebih gampang sampai.", "Short passes first. They arrive more easily."),
    to("mid", 0.38, 0.5, "Habis mengoper, bergerak lagi dan bantu teman.", "After a pass, move again and help your teammate."),
  ],
  attack: [
    to("mid", 0.4, 0.46, "Maju bareng dengan umpan pendek. Jangan selalu umpan jauh.", "Go forward together with short passes, not always long ones."),
    to("wing", 0.88, 0.66, "Ada teman jauh yang kosong dan pede? Umpan jauh, gas aja!", "Somebody far away is free and you feel confident? Play it long!"),
    to("same", 0.86, 0.72, "Awas offside! Yang depan tunggu sejajar bek lawan. Wasit cuma 1, bisa salah.", "Mind offside: forwards wait level with their defence. The 1 referee can be wrong.", { football: true }),
    to("mid", 0.56, 0.64, "Balik ke tengah. Depan terbuka? Boleh coba dari jauh.", "Back to the middle. Open ahead? Try one from far."),
    to("same", 0.55, 0.66, "Tembak! Tidak gol juga tidak apa-apa.", "Shoot! No goal is no problem.", { goal: true }),
  ],
  lost: [
    to("mid", 0.6, 0.56, "Kita menyerang. Satu bek ikut maju, boleh saja.", "We attack. One defender joins in, which is fine.", { runs: [["side", [0.9, 0.62]]] }),
    foe(0.64, 0.64, "Bola hilang! Tempat yang ditinggal jadi kosong.", "The ball is lost! The place left behind is empty.", danger),
    foe(0.66, 0.56, "Yang terdekat menahan, yang lain langsung balik.", "The nearest one delays them, the others run back at once.", { press: 1 }),
    foe(0.64, 0.5, "Semua mau capek: balik lagi ke posisi semula.", "Everyone works hard: back to where they were.", { press: 1, ...safe }),
  ],
  defend: [
    foe(0.4, 0.56, "Lawan datang. Semua turun dan rapat, tutup ruang.", "They are coming. Everybody drops and closes the space."),
    foe(0.42, 0.46, "Satu orang dekati bola, yang lain jaga di belakangnya.", "One goes to the ball, the others cover behind.", { press: 1 }),
    foe(0.45, 0.42, "Bola 50:50 jangan terlalu dipaksa. Ingat, Senin kerja!", "Do not force a 50:50 ball. Remember, work on Monday!", { press: 1 }),
    to("any", 0.44, 0.36, "Dapat bola? Tenang dulu, jangan panik.", "Won it? Calm down first, no panic.", safe),
    to("mid", 0.62, 0.42, "Oper pendek lagi ke teman yang kosong.", "Pass short again to a free teammate.", safe),
  ],
};

/** The same rules on a futsal court. */
const OWN_FUTSAL: Phases = {
  hold: [
    to("back", 0.5, 0.28, "Yang pegang bola angkat kepala, cari teman yang kosong.", "Whoever has the ball looks up for a teammate who is free."),
    to("wing", 0.15, 0.44, "Yang lain cari ruang kosong. Utamakan umpan pendek.", "The others find free space. Short passes first."),
    to("any", 0.48, 0.36, "Habis mengoper langsung pindah dan bantu teman.", "After a pass, move at once and help your teammate.", { runs: [["passer", [0.28, 0.6]]] }),
  ],
  attack: [
    to("back", 0.5, 0.36, "Maju bareng dengan umpan pendek. Jangan selalu umpan jauh.", "Go forward together with short passes, not always long ones."),
    to("wing", 0.84, 0.58, "Ada teman jauh yang kosong dan pede? Umpan jauh, gas aja!", "Somebody far away is free and you feel confident? Play it long!"),
    to("any", 0.52, 0.6, "Balik ke tengah. Depan terbuka? Boleh coba dari jauh.", "Back to the middle. Open ahead? Try one from far."),
    to("same", 0.52, 0.63, "Tembak! Tidak gol juga tidak apa-apa.", "Shoot! No goal is no problem.", { goal: true }),
  ],
  lost: [
    to("wing", 0.82, 0.58, "Kita menyerang. Keluar posisi? Boleh saja.", "We attack. Leaving your place? That is fine."),
    foe(0.74, 0.65, "Bola hilang! Tempat yang ditinggal jadi kosong.", "The ball is lost! The place left behind is empty.", danger),
    foe(0.66, 0.56, "Yang terdekat menahan, yang lain langsung balik.", "The nearest one delays them, the others run back at once.", { press: 1 }),
    foe(0.62, 0.48, "Semua mau capek: balik lagi ke posisi semula.", "Everyone works hard: back to where they were.", { press: 1, ...safe }),
  ],
  defend: [
    foe(0.4, 0.6, "Lawan datang. Semua turun dan rapat, tutup ruang.", "They are coming. Everybody drops and closes the space."),
    foe(0.44, 0.48, "Satu orang dekati bola, yang lain jaga di belakangnya.", "One goes to the ball, the others cover behind.", { press: 1 }),
    foe(0.47, 0.44, "Bola 50:50 jangan terlalu dipaksa. Ingat, Senin kerja!", "Do not force a 50:50 ball. Remember, work on Monday!", { press: 1 }),
    to("any", 0.46, 0.36, "Dapat bola? Tenang, oper pendek ke yang kosong.", "Won it? Stay calm and pass short to a free teammate.", safe),
  ],
};

const STYLES: Record<Exclude<Strategy, "joinfc">, Style> = {
  control: {
    name: "Control Possession",
    about: ["Kuasai bola dengan sabar, serang saat celahnya ada.", "Keep the ball patiently and attack when a gap opens."],
    shape: { width: 1.08, up: 0.05, length: 0.36 },
    hold: [
      to("back", 0.38, 0.32, "Bek saling oper. Tidak perlu maju kalau belum ada celah.", "Defenders pass to each other. No need to go forward without a gap."),
      to("back", 0.62, 0.32, "Pindahkan bola pelan-pelan, pancing lawan keluar.", "Move the ball calmly and lure them out."),
      to("side", 0.9, 0.42, "Geser bola ke samping supaya lawan ikut bergeser.", "Move the ball wide so that they have to shift."),
      to("mid", 0.6, 0.46, "Kembali ke tengah. Lawan lari terus, kita hemat tenaga.", "Back to the middle. They keep running, we save energy."),
    ],
    attack: [
      to("back", 0.4, 0.34, "Mulai dari bek. Semua melebar supaya lapangan jadi luas.", "Start from the back. Everyone spreads out to make the pitch big."),
      to("mid", 0.42, 0.5, "Oper pendek ke tengah. Tidak usah buru-buru.", "Short pass into midfield. No need to hurry."),
      to("wing", 0.1, 0.66, "Coba lewat kiri. Tertutup? Jangan dipaksa.", "Try the left. Closed down? Do not force it."),
      to("mid", 0.5, 0.6, "Balik ke tengah, cari celah di sisi lain.", "Back to the middle, look for a gap on the other side."),
      to("front", 0.56, 0.8, "Celah terbuka, umpan ke depan!", "There is the gap: pass forward!"),
      to("same", 0.56, 0.84, "Selesaikan dengan tenang.", "Finish it calmly.", { goal: true }),
    ],
    lost: [
      to("mid", 0.5, 0.58, "Kita menguasai bola, tim sedang melebar.", "We have the ball and the team is spread out."),
      foe(0.56, 0.65, "Bola hilang! Jarak antar pemain masih jauh.", "The ball is lost while we are still far apart!", danger),
      foe(0.56, 0.62, "Dua terdekat menekan, yang lain merapat.", "The nearest two press, the others close up.", { press: 2 }),
      to("any", 0.52, 0.57, "Bola didapat lagi. Mulai sabar dari awal.", "We have it back. Start patiently again.", safe),
    ],
    defend: [
      foe(0.42, 0.7, "Garis bek naik, jadi jarak antar pemain rapat.", "The back line moves up, so the team stays close together."),
      foe(0.84, 0.64, "Arahkan lawan ke pinggir, tengah kita tutup.", "Steer them wide and close the middle.", { press: 1 }),
      foe(0.86, 0.58, "Di pinggir, jepit berdua.", "At the side, trap them with two.", { press: 2 }),
      to("any", 0.8, 0.52, "Bola direbut? Tahan dulu, mulai lagi dengan sabar.", "Won it back? Keep it and patiently start again.", safe),
    ],
  },
  gegenpress: {
    name: "Gegenpress",
    about: ["Bola hilang? Langsung kejar ramai-ramai saat itu juga.", "Lost the ball? Everybody hunts it right away."],
    shape: { width: 0.92, up: 0.1, length: 0.34 },
    hold: [
      to("back", 0.4, 0.38, "Bek ikut naik supaya jarak antar pemain dekat.", "Defenders move up too, so the team stays close."),
      to("mid", 0.44, 0.52, "Tahan bola sebentar saja, lalu cari jalan ke depan.", "Keep the ball only briefly, then look forward."),
      to("back", 0.6, 0.42, "Tertutup? Balik ke bek yang sudah ikut naik.", "Blocked? Back to a defender who has moved up."),
    ],
    attack: [
      to("mid", 0.44, 0.52, "Main cepat dan maju bersama-sama.", "Play fast and move up together."),
      to("wing", 0.82, 0.7, "Langsung oper ke depan, jangan lama pegang bola.", "Pass forward at once, do not hold the ball."),
      to("front", 0.54, 0.82, "Serang saat lawan belum siap.", "Attack before they are ready."),
      to("same", 0.54, 0.85, "Tembak!", "Shoot it!", { goal: true }),
    ],
    lost: [
      to("front", 0.5, 0.74, "Kita menyerang ramai-ramai dan berdekatan.", "We attack with many, close to each other."),
      foe(0.5, 0.81, "Bola hilang! Jangan mundur dulu.", "The ball is lost! Do not run back yet.", danger),
      foe(0.52, 0.78, "Yang terdekat langsung kepung, sekitar 5 detik.", "The nearest players surround them at once, for about 5 seconds.", { press: 4, sign: "PRESS!" }),
      to("any", 0.5, 0.72, "Bola didapat dekat gawang lawan!", "The ball is won close to their goal!", safe),
      to("same", 0.52, 0.8, "Serang lagi sebelum mereka rapi.", "Attack again before they are organised.", { goal: true }),
    ],
    defend: [
      foe(0.38, 0.82, "Lawan mulai dari belakang. Kita sudah menunggu di depan.", "They start from the back. We are already waiting up front."),
      foe(0.36, 0.8, "Tekan bek mereka, tutup semua umpan pendek.", "Press their defenders and block every short pass.", { press: 3, sign: "PRESS!" }),
      foe(0.44, 0.56, "Lawan lolos dari tekanan. Hati-hati!", "They get through the press. Careful!", danger),
      foe(0.46, 0.46, "Kalau tekanan lewat, semua cepat lari balik.", "If they get through, everyone runs back quickly.", { press: 1 }),
    ],
  },
  tiki: {
    name: "Tiki-Taka",
    about: ["Banyak umpan pendek, selalu buat segitiga.", "Many short passes, always forming triangles."],
    shape: { width: 0.8, up: 0.08, length: 0.34 },
    hold: [
      to("back", 0.42, 0.36, "Berdiri berdekatan. Selalu ada dua pilihan umpan.", "Stand close together. There are always two passes."),
      to("mid", 0.4, 0.5, "Oper pendek, satu dua sentuhan.", "Short passes, one or two touches."),
      to("mid", 0.6, 0.5, "Habis oper, pindah tempat supaya segitiganya tetap ada.", "After a pass, move so that the triangle stays."),
      to("back", 0.58, 0.36, "Jalan tertutup? Balik ke bek, mulai lagi.", "Blocked? Go back to a defender and start again."),
    ],
    attack: [
      to("back", 0.42, 0.38, "Mulai pendek dari belakang.", "Start short from the back."),
      to("mid", 0.4, 0.52, "Buat segitiga: yang pegang bola selalu punya 2 pilihan.", "Make triangles: whoever has the ball always has 2 options."),
      to("mid", 0.58, 0.6, "Oper, lalu bergerak lagi. Satu dua sentuhan saja.", "Pass, then move again. One or two touches only."),
      to("wing", 0.74, 0.7, "Lawan capek mengejar, celah mulai terbuka.", "They tire from chasing and gaps appear."),
      to("front", 0.56, 0.82, "Umpan pendek terakhir ke depan gawang.", "One last short pass in front of goal."),
      to("same", 0.55, 0.85, "Selesaikan!", "Finish it off!", { goal: true }),
    ],
    lost: [
      to("mid", 0.5, 0.6, "Kita main umpan pendek di daerah lawan.", "We pass short in their half."),
      foe(0.54, 0.67, "Umpan terpotong.", "A pass is cut out.", danger),
      foe(0.55, 0.65, "Karena berdekatan, tiga orang bisa langsung menekan.", "Being close together, three players can press at once.", { press: 3 }),
      to("any", 0.52, 0.59, "Bola didapat lagi, lanjut umpan pendek.", "We have it again, back to short passes.", safe),
    ],
    defend: [
      foe(0.4, 0.74, "Rebut bola setinggi mungkin, jauh dari gawang sendiri.", "Win the ball as high as possible, far from your own goal."),
      foe(0.4, 0.7, "Dua orang menekan, yang lain tutup jalan umpan.", "Two press, the others block the passes.", { press: 2 }),
      to("any", 0.42, 0.63, "Dapat bola!", "We win the ball!", safe),
      to("mid", 0.58, 0.56, "Langsung main umpan pendek lagi.", "Go straight back to short passes.", safe),
    ],
  },
  vertical: {
    name: "Vertical Tiki-Taka",
    about: ["Umpan pendek juga, tapi selalu maju lewat tengah.", "Short passes too, but always forward through the middle."],
    shape: { width: 0.74, up: 0.03, length: 0.34 },
    hold: [
      to("back", 0.5, 0.34, "Bek menunggu teman di tengah kosong.", "The defender waits until a midfielder is free."),
      to("mid", 0.46, 0.5, "Oper ke tengah, langsung lihat ke depan.", "Pass into midfield and look forward at once."),
      to("mid", 0.6, 0.54, "Belum ada jalan? Oper pendek lagi, tetap di tengah.", "No way yet? Another short pass, staying in the middle."),
    ],
    attack: [
      to("back", 0.48, 0.34, "Semua merapat ke tengah.", "Everyone moves towards the middle."),
      to("mid", 0.45, 0.5, "Umpan pendek, tapi arahnya ke depan.", "Short passes, but going forward."),
      to("front", 0.52, 0.7, "Depan menerima dan menahan bola sebentar.", "The forward receives and holds the ball for a moment."),
      to("mid", 0.58, 0.6, "Satu-dua! Balik ke teman yang datang dari belakang.", "One-two! Back to the teammate arriving from behind."),
      to("front", 0.5, 0.82, "Terobosan lewat tengah.", "A through ball down the middle."),
      to("same", 0.52, 0.85, "Selesaikan!", "Finish it off!", { goal: true }),
    ],
    lost: [
      to("mid", 0.48, 0.54, "Kita menyerang lewat tengah yang ramai.", "We attack through the crowded middle."),
      foe(0.52, 0.61, "Bola hilang di tengah.", "The ball is lost in the middle.", danger),
      foe(0.52, 0.58, "Langsung tekan, tutup jalan lewat tengah.", "Press at once and close the middle.", { press: 3, ...safe }),
    ],
    defend: [
      foe(0.5, 0.6, "Tengah dijaga rapat.", "The middle is kept tight."),
      foe(0.84, 0.54, "Lawan pindah ke pinggir, karena tengah tertutup.", "They go wide because the middle is closed."),
      foe(0.85, 0.48, "Satu tim bergeser bareng ke sisi bola.", "The whole team shifts to the side of the ball.", { press: 2, ...safe }),
    ],
  },
  wing: {
    name: "Wing Play",
    about: ["Serang lewat sisi lapangan, lalu umpan silang.", "Attack down the sides, then cross the ball."],
    shape: { width: 1.12, up: 0, length: 0.38 },
    hold: [
      to("back", 0.6, 0.32, "Semua melebar. Lihat sisi mana yang kosong.", "Everyone spreads out. See which side is free."),
      to("mid", 0.5, 0.46, "Pancing lawan ke tengah dulu.", "Draw them into the middle first."),
      to("side", 0.91, 0.46, "Sekarang sisi luar kosong. Oper ke samping!", "Now the outside is free. Pass it wide!"),
    ],
    attack: [
      to("side", 0.9, 0.44, "Bola ke samping. Pemain sisi berdiri selebar mungkin.", "Ball to the side. Wide players stand as wide as they can."),
      to("wing", 0.92, 0.64, "Oper ke depan, tetap di pinggir.", "Pass it up the line, staying wide."),
      to("same", 0.9, 0.8, "Bawa bola maju. Teman di belakangnya ikut naik.", "Take it forward. A teammate follows from behind.", { runs: [["side", [0.9, 0.62]], ["front", [0.5, 0.8]]] }),
      to("front", 0.52, 0.86, "Umpan silang ke tengah. Sambut!", "Cross into the middle. Go and meet it!"),
      to("same", 0.53, 0.87, "Selesaikan!", "Finish it off!", { goal: true }),
    ],
    lost: [
      to("wing", 0.9, 0.76, "Kita menyerang lewat sisi, siap umpan silang.", "We attack down the side, ready to cross."),
      foe(0.74, 0.8, "Umpan silang dipotong, sisi kita kosong.", "The cross is cut out and our side is open.", danger),
      foe(0.78, 0.66, "Yang dekat menahan dulu.", "The nearest one delays them first.", { press: 1 }),
      foe(0.78, 0.54, "Yang tadi naik lari balik ke sisinya.", "Those who went up run back to their side.", { press: 1, ...safe }),
    ],
    defend: [
      foe(0.84, 0.58, "Lawan menyerang lewat sisi.", "They attack down the side."),
      foe(0.86, 0.46, "Jaga sisi berdua: sayap membantu bek.", "Guard the side in pairs: the winger helps the full-back.", { press: 2 }),
      to("any", 0.8, 0.38, "Bola direbut!", "We win the ball!", safe),
      to("wing", 0.92, 0.52, "Langsung keluarkan lagi ke samping.", "Send it straight out wide again.", safe),
    ],
  },
  route: {
    name: "Route One",
    about: ["Bola jauh langsung ke depan, lalu rebut bola pantulnya.", "Long balls straight to the front, then win the second ball."],
    shape: { width: 0.95, up: 0, length: 0.42 },
    hold: [
      to("back", 0.42, 0.26, "Tidak lama-lama pegang bola di belakang.", "Do not keep the ball at the back for long."),
      to("keeper", 0.5, 0.08, "Ditekan? Balikkan ke kiper, siapkan tendangan jauh.", "Under pressure? Back to the keeper, ready for a long kick."),
      to("back", 0.6, 0.24, "Depan belum siap? Oper ke bek lain dulu.", "Forwards not ready? Use another defender first."),
    ],
    attack: [
      to("keeper", 0.5, 0.1, "Kiper pegang bola. Tidak perlu lewat tengah.", "The keeper has it. No need to go through midfield."),
      to("front", 0.5, 0.6, "Tendang jauh ke pemain depan yang kuat duel.", "Kick it long to a forward who is strong in duels."),
      to("mid", 0.46, 0.55, "Bola pantul jatuh ke tengah. Teman maju merebut!", "The second ball drops into midfield. Move up and win it!"),
      to("front", 0.56, 0.8, "Langsung kirim lagi ke depan.", "Send it straight forward again."),
      to("same", 0.56, 0.84, "Dapat bolanya? Langsung tembak!", "Got the ball? Shoot right away!", { goal: true }),
    ],
    lost: [
      to("front", 0.5, 0.64, "Bola jauh ke depan, kita berebut dengan bek lawan.", "A long ball forward, we fight their defender for it."),
      foe(0.5, 0.71, "Kalah duel, bola ke lawan.", "The duel is lost and they have the ball.", danger),
      foe(0.5, 0.6, "Tidak masalah, bek kita masih di tempatnya.", "No problem, our defenders are still in place.", { press: 1, ...safe }),
    ],
    defend: [
      foe(0.45, 0.54, "Jaga bentuk, jangan keluar dari posisi.", "Keep the shape, do not leave your position."),
      foe(0.48, 0.42, "Halau di tengah, jangan kasih lewat.", "Stop them in the middle, let nobody past.", { press: 2 }),
      to("any", 0.46, 0.34, "Bola didapat.", "We have the ball.", safe),
      to("front", 0.52, 0.6, "Langsung tendang jauh lagi.", "Straight away another long ball.", safe),
    ],
  },
  fluid: {
    name: "Fluid Counter-Attack",
    about: ["Tunggu di belakang, lalu balas cepat dengan umpan pendek.", "Wait at the back, then break quickly with short passes."],
    shape: { width: 0.98, up: -0.03, length: 0.34 },
    hold: [
      to("back", 0.44, 0.24, "Baru dapat bola? Tenangkan dulu sebentar.", "Just won the ball? Calm it down for a moment."),
      to("mid", 0.46, 0.38, "Lawan masih maju? Siap-siap lari. Kalau tidak, tahan bolanya.", "Are they still pushed up? Get ready to run. If not, keep the ball."),
      to("side", 0.89, 0.42, "Buka ke samping supaya lawan ikut melebar.", "Open up to the side so that they spread out."),
    ],
    attack: [
      foe(0.48, 0.42, "Lawan sedang maju ramai-ramai.", "They are coming forward with many.", { press: 2 }),
      to("any", 0.46, 0.35, "Bola direbut! Belakang mereka kosong.", "We win it! Their back is open."),
      to("wing", 0.82, 0.5, "Umpan cepat ke sisi.", "A quick pass to the side."),
      to("same", 0.8, 0.66, "Tiga atau empat orang lari bareng ke ruang kosong.", "Three or four run together into the space.", { runs: [["front", [0.5, 0.7]]] }),
      to("front", 0.54, 0.82, "Oper ke depan gawang.", "Pass it in front of goal."),
      to("same", 0.54, 0.85, "Selesaikan sebelum lawan sempat balik!", "Finish before they can get back!", { goal: true }),
    ],
    lost: [
      to("wing", 0.82, 0.62, "Kita sedang serangan balik.", "We are on the counter-attack."),
      foe(0.74, 0.67, "Serangan balik gagal.", "The counter-attack fails.", danger),
      foe(0.6, 0.6, "Jangan dikejar terus. Semua mundur.", "Do not keep chasing. Everybody drops back."),
      foe(0.54, 0.54, "Rapikan barisan di belakang.", "Get back in line at the back.", safe),
    ],
    defend: [
      foe(0.4, 0.62, "Bertahan agak dalam, biarkan lawan maju.", "Defend fairly deep and let them come."),
      foe(0.54, 0.46, "Tunggu sampai lawan masuk daerah kita.", "Wait until they enter our area."),
      foe(0.55, 0.4, "Sekarang tekan!", "Now press them!", { press: 2 }),
      to("any", 0.53, 0.33, "Rebut, dan siap balas menyerang.", "Win it and be ready to break.", safe),
    ],
  },
  direct: {
    name: "Direct Counter-Attack",
    about: ["Rebut bola, langsung kirim jauh ke ruang kosong di depan.", "Win the ball and send it long into the space ahead."],
    shape: { width: 0.95, up: -0.04, length: 0.4 },
    hold: [
      to("keeper", 0.5, 0.08, "Kiper pegang bola, lihat dulu ke depan.", "The keeper has the ball and looks ahead first."),
      to("back", 0.42, 0.22, "Depan belum siap? Tahan sebentar di bek.", "Forwards not ready? Keep it at the back for a moment."),
      to("back", 0.6, 0.24, "Pindahkan ke bek lain sambil menunggu yang depan lari.", "Move it to another defender while the forwards get going."),
    ],
    attack: [
      foe(0.46, 0.4, "Lawan sedang naik semua.", "They are all pushed up.", { press: 2 }),
      to("any", 0.44, 0.32, "Bola direbut di belakang.", "The ball is won at the back."),
      to("front", 0.54, 0.66, "Langsung umpan jauh ke ruang kosong.", "Go long at once, into the open space."),
      to("same", 0.55, 0.8, "Depan adu lari dengan bek lawan.", "The forward races their defenders."),
      to("same", 0.55, 0.84, "Tembak!", "Shoot it!", { goal: true }),
    ],
    lost: [
      to("back", 0.42, 0.32, "Siap umpan jauh ke depan.", "Ready for a long ball forward."),
      foe(0.5, 0.66, "Umpan jauhnya terpotong.", "The long ball is cut out.", danger),
      foe(0.5, 0.56, "Yang lain memang masih di belakang, jadi tetap aman.", "The others stayed back, so we are still safe.", { press: 1, ...safe }),
    ],
    defend: [
      foe(0.45, 0.58, "Biarkan lawan naik supaya belakang mereka kosong.", "Let them come up so that the space behind them opens."),
      foe(0.54, 0.44, "Rapat di tengah.", "Stay tight in the middle."),
      foe(0.54, 0.39, "Dekati bersama-sama.", "Close them down together.", { press: 2 }),
      to("any", 0.52, 0.32, "Rebut, lalu langsung lihat ke depan.", "Win it, then look forward at once.", safe),
    ],
  },
  catenaccio: {
    name: "Catenaccio",
    about: ["Bertahan sangat rapi, satu gol pun cukup.", "Defend in strict order; one goal is enough."],
    shape: { width: 0.9, up: -0.05, length: 0.34 },
    hold: [
      to("back", 0.42, 0.22, "Oper aman di belakang, biar waktu berjalan.", "Safe passes at the back while the clock runs."),
      to("side", 0.88, 0.32, "Ke samping kalau tengah ramai.", "Go wide when the middle is crowded."),
      to("back", 0.6, 0.22, "Tertutup? Balik lagi ke belakang.", "Closed down? Back again."),
      to("keeper", 0.5, 0.08, "Ragu? Kembali ke kiper.", "In doubt? Back to the keeper."),
    ],
    attack: [
      to("back", 0.45, 0.26, "Main pelan dan jangan ambil risiko.", "Play slowly and take no risks."),
      to("front", 0.52, 0.62, "Bola panjang ke depan, cukup 2 atau 3 orang yang maju.", "Long ball forward; only 2 or 3 go with it."),
      to("same", 0.54, 0.78, "Yang lain tetap di belakang.", "The others stay at the back."),
      to("same", 0.54, 0.82, "Kesempatannya sedikit, jadi manfaatkan. Bola mati juga!", "Chances are few, so use them. Set pieces too!", { goal: true }),
    ],
    lost: [
      to("front", 0.52, 0.62, "Hanya sedikit orang yang menyerang.", "Only a few players attack."),
      foe(0.52, 0.69, "Bola hilang di depan.", "The ball is lost up front.", danger),
      foe(0.5, 0.56, "Barisan belakang tidak ikut naik, jadi tetap lengkap.", "The back line never went up, so it is still complete.", safe),
    ],
    defend: [
      foe(0.42, 0.5, "Semua di belakang bola.", "Everybody is behind the ball."),
      foe(0.44, 0.42, "Satu menekan, yang di belakangnya siap menutup.", "One presses, the one behind is ready to cover.", { press: 1 }),
      foe(0.56, 0.34, "Lawan lolos satu, masih ada satu lagi yang menjaga.", "If they beat one, there is always another one behind.", { press: 2 }),
      to("any", 0.54, 0.26, "Direbut. Gawang tetap aman.", "Won. The goal stays safe.", safe),
    ],
  },
  park: {
    name: "Park the Bus",
    about: ["Semua di belakang. Cocok saat sedang unggul.", "Everybody behind the ball. Good for protecting a lead."],
    shape: { width: 0.85, up: -0.1, length: 0.28 },
    hold: [
      to("keeper", 0.5, 0.08, "Kiper tidak buru-buru, semua rapikan posisi.", "The keeper takes time while everyone gets in place."),
      to("side", 0.88, 0.28, "Bawa bola ke pinggir, jauh dari gawang kita.", "Take the ball to the side, away from our goal."),
      to("back", 0.6, 0.2, "Balik lagi ke belakang, biar waktu berjalan.", "Back again, and let the clock run."),
    ],
    attack: [
      to("back", 0.45, 0.2, "Dapat bola? Jangan main di depan gawang sendiri.", "Won it? Do not play in front of your own goal."),
      to("front", 0.56, 0.58, "Buang jauh. Satu orang di depan mengejar bolanya.", "Clear it long. One player up front chases the ball."),
      to("same", 0.56, 0.74, "Bawa maju kalau ada ruang.", "Carry it forward if there is space."),
      to("same", 0.55, 0.78, "Ada kesempatan, tembak. Kalau tidak, tahan bolanya.", "If there is a chance, shoot. If not, hold the ball.", { goal: true }),
    ],
    lost: [
      to("front", 0.54, 0.56, "Bola di depan, yang lain tetap jaga.", "The ball is up front, the others keep guard."),
      foe(0.54, 0.63, "Bola hilang.", "The ball is lost.", danger),
      foe(0.5, 0.5, "Tidak perlu mengejar. Semua langsung ke belakang bola.", "No need to chase. Everybody gets behind the ball.", safe),
    ],
    defend: [
      foe(0.45, 0.46, "Semua di depan kotak sendiri, rapat sekali.", "Everybody in front of their own box, very close together."),
      foe(0.84, 0.36, "Lawan ke pinggir? Biarkan, tengah tetap tertutup.", "They go wide? Let them, the middle stays closed."),
      foe(0.82, 0.3, "Yang terdekat menghadang umpan silang.", "The nearest one blocks the cross.", { press: 1 }),
      to("any", 0.74, 0.22, "Dapat bola, langsung buang jauh.", "Got the ball? Clear it long at once.", safe),
    ],
  },
  rotation: {
    name: ["Rotasi", "Rotation"],
    about: ["Habis mengoper langsung pindah, teman mengisi tempatmu.", "Move right after the pass; a teammate fills the place."],
    shape: { width: 1, up: 0.04, length: 0.4 },
    hold: [
      to("back", 0.5, 0.3, "Semua siap bergerak. Tidak ada tempat yang tetap.", "Everybody is ready to move. No place is fixed."),
      to("wing", 0.16, 0.46, "Oper ke sisi.", "Pass to the side."),
      to("any", 0.48, 0.34, "Yang tadi mengoper lari ke depan, teman mengisi tempatnya.", "The passer runs forward and a teammate fills the place.", { runs: [["passer", [0.3, 0.7]]] }),
    ],
    attack: [
      to("back", 0.5, 0.36, "Putar terus sampai penjaga lawan bingung.", "Keep rotating until their markers are confused."),
      to("wing", 0.84, 0.52, "Oper ke sisi, lalu langsung lari.", "Pass to the side, then run at once."),
      to("same", 0.84, 0.6, "Penjaga lawan terlambat ikut!", "Their marker follows too late!", { runs: [["back", [0.56, 0.72]]] }),
      to("any", 0.54, 0.8, "Oper ke yang berlari.", "Pass to the one running."),
      to("same", 0.54, 0.84, "Tembak!", "Shoot it!", { goal: true }),
    ],
    lost: [
      to("wing", 0.82, 0.56, "Kita sedang berputar.", "We are rotating."),
      foe(0.72, 0.62, "Operan terpotong!", "The pass is cut out!", danger),
      foe(0.66, 0.54, "Yang terdekat menahan dulu.", "The nearest one delays them.", { press: 1 }),
      foe(0.62, 0.46, "Turun ke tempat terdekat, tidak harus tempat asal.", "Drop to the nearest place, not always your own.", { press: 1, ...safe }),
    ],
    defend: [
      foe(0.4, 0.6, "Masing-masing jaga satu lawan terdekat.", "Each marks the nearest opponent."),
      foe(0.62, 0.52, "Lawan bertukar tempat? Tukar jagaan juga, sambil teriak.", "They swap places? Swap markers too, and shout.", { press: 1 }),
      to("any", 0.56, 0.44, "Bola direbut. Mulai berputar lagi.", "We win the ball. Start rotating again.", safe),
    ],
  },
  pivot: {
    name: ["Main Lewat Depan (Pivot)", "Through the Pivot"],
    about: ["Umpan ke pemain depan, dia menahan bola sampai teman datang.", "Pass to the front player, who holds the ball until teammates arrive."],
    shape: { width: 1, up: 0, length: 0.42 },
    hold: [
      to("back", 0.5, 0.28, "Yang di belakang lihat ke depan dulu.", "The player at the back looks forward first."),
      to("wing", 0.14, 0.46, "Jalan ke depan tertutup? Lewat sisi dulu.", "The way forward is blocked? Use the side first."),
      to("back", 0.48, 0.32, "Balik lagi, tunggu yang depan lepas dari penjaganya.", "Back again, until the front player gets free."),
    ],
    attack: [
      to("back", 0.5, 0.32, "Yang depan sudah lepas. Sekarang!", "The front player is free. Now!"),
      to("front", 0.46, 0.72, "Umpan ke depan. Dia menahan bola membelakangi gawang.", "Pass forward. They hold the ball with their back to goal."),
      to("wing", 0.66, 0.66, "Balik ke teman yang datang.", "Lay it back to a teammate arriving."),
      to("same", 0.62, 0.7, "Langsung tembak!", "Shoot at once!", { goal: true }),
    ],
    lost: [
      to("front", 0.5, 0.72, "Bola ada di pemain depan.", "The front player has the ball."),
      foe(0.52, 0.79, "Bola di depan direbut.", "The ball is lost up front.", danger),
      foe(0.54, 0.74, "Yang depan langsung mengganggu, tiga lainnya turun.", "The front player bothers them, the other three drop.", { press: 1, ...safe }),
    ],
    defend: [
      foe(0.45, 0.68, "Pemain depan menutup jalan lewat tengah.", "The front player closes the middle."),
      foe(0.82, 0.58, "Lawan terpaksa ke pinggir.", "They have to go wide.", { press: 1 }),
      to("any", 0.74, 0.5, "Bola direbut.", "We win the ball.", safe),
      to("front", 0.5, 0.72, "Langsung cari pemain depan.", "Look for the front player at once.", safe),
    ],
  },
  fullpress: {
    name: ["Tekan Satu Lapangan", "Full-Court Press"],
    about: ["Jaga lawan sejak dari kiper mereka. Capek, tapi bola cepat didapat.", "Mark them from their keeper on. Tiring, but the ball is won early."],
    shape: { width: 0.95, up: 0.14, length: 0.38 },
    hold: [
      to("back", 0.5, 0.36, "Jangan lama-lama pegang bola di belakang.", "Do not keep the ball at the back for long."),
      to("wing", 0.84, 0.54, "Cepat oper ke depan.", "Pass it forward quickly."),
      to("any", 0.5, 0.56, "Semua ikut naik, jaraknya rapat.", "Everybody moves up and stays close."),
    ],
    attack: [
      foe(0.6, 0.74, "Lawan mulai dari belakang, kita tekan.", "They start from the back and we press.", { press: 2, sign: "PRESS!" }),
      to("any", 0.58, 0.67, "Bola direbut dekat gawang mereka!", "The ball is won near their goal!"),
      to("any", 0.42, 0.76, "Satu operan saja.", "Just one pass."),
      to("same", 0.44, 0.8, "Tembak sebelum mereka siap!", "Shoot before they are ready!", { goal: true }),
    ],
    lost: [
      to("wing", 0.82, 0.62, "Kita menyerang dengan cepat.", "We attack quickly."),
      foe(0.78, 0.7, "Bola hilang!", "The ball is lost!", danger),
      foe(0.8, 0.68, "Dua terdekat langsung menjepit.", "The nearest two trap them at once.", { press: 2, sign: "PRESS!" }),
      to("any", 0.74, 0.6, "Dapat lagi!", "We have it back!", safe),
    ],
    defend: [
      foe(0.5, 0.82, "Semua maju dan jaga satu lawan.", "Everybody moves up and marks one opponent."),
      foe(0.84, 0.78, "Arahkan ke pojok, lalu jepit berdua.", "Steer them into the corner and trap them.", { press: 2, sign: "PRESS!" }),
      foe(0.6, 0.5, "Lolos? Bahaya, belakang kita kosong.", "They get through? Danger, our back is open.", danger),
      foe(0.56, 0.42, "Semua lari balik secepatnya.", "Everybody runs back as fast as possible.", { press: 1 }),
    ],
  },
  lowblock: {
    name: ["Tunggu dan Balas", "Wait and Counter"],
    about: ["Tunggu di daerah sendiri, rebut, lalu lari cepat.", "Wait in your own half, win the ball, then run."],
    shape: { width: 0.95, up: -0.06, length: 0.32 },
    hold: [
      to("back", 0.5, 0.24, "Tenang di belakang. Biar lawan yang maju.", "Calm at the back. Let them come."),
      to("wing", 0.16, 0.38, "Oper aman ke sisi.", "A safe pass to the side."),
      to("keeper", 0.5, 0.08, "Tertutup? Balik ke kiper.", "Closed down? Back to the keeper."),
    ],
    attack: [
      foe(0.44, 0.4, "Lawan maju semua.", "They all come forward.", { press: 1 }),
      to("any", 0.46, 0.32, "Bola direbut!", "We win the ball!"),
      to("wing", 0.82, 0.54, "Langsung oper ke yang lari.", "Pass at once to the one running."),
      to("same", 0.78, 0.7, "Dua lawan satu! Teman lari ke tiang jauh.", "Two against one! A teammate runs to the far post.", { runs: [["front", [0.42, 0.74]]] }),
      to("front", 0.42, 0.82, "Oper ke tiang jauh.", "Pass it to the far post."),
      to("same", 0.44, 0.85, "Tinggal dorong masuk!", "Just push it in!", { goal: true }),
    ],
    lost: [
      to("wing", 0.8, 0.6, "Serangan balik sedang jalan.", "We are on the counter."),
      foe(0.72, 0.66, "Bola hilang.", "The ball is lost.", danger),
      foe(0.6, 0.56, "Jangan dikejar. Semua mundur ke daerah sendiri.", "Do not chase. Everybody drops into our own half.", safe),
    ],
    defend: [
      foe(0.4, 0.6, "Semua di daerah sendiri.", "Everybody in our own half."),
      foe(0.56, 0.46, "Rapat di tengah. Tembakan jauh biarkan saja ke kiper.", "Tight in the middle. Leave long shots to the keeper."),
      foe(0.54, 0.4, "Lawan dekat? Sekarang tekan.", "They are close? Now press.", { press: 1 }),
      to("any", 0.5, 0.32, "Rebut, siap lari.", "Win it, ready to run.", safe),
    ],
  },
  powerplay: {
    name: ["Kiper Ikut Main (Power Play)", "Power Play"],
    about: ["Kiper maju jadi pemain kelima. Dipakai saat ketinggalan skor.", "The keeper joins as a fifth player. For when you are behind."],
    shape: { width: 1.05, up: -0.04, length: 0.36 },
    hold: [
      to("back", 0.34, 0.42, "Kiper maju, jadi kita menang jumlah orang.", "The keeper moves up, so we have one more player.", { runs: [["keeper", [0.5, 0.3]]] }),
      to("keeper", 0.52, 0.36, "Oper lewat kiper, jangan buru-buru.", "Pass through the keeper, no hurry."),
      to("wing", 0.86, 0.54, "Keliling terus sampai ada yang kosong.", "Keep it going round until somebody is free.", { runs: [["keeper", [0.52, 0.38]]] }),
    ],
    attack: [
      to("keeper", 0.5, 0.38, "Kiper pegang bola di tengah.", "The keeper has the ball in the middle."),
      to("wing", 0.14, 0.6, "Lawan bergeser ke sisi bola.", "They shift to the side of the ball.", { runs: [["keeper", [0.5, 0.42]]] }),
      to("any", 0.72, 0.76, "Teman di tiang jauh kosong. Oper!", "A teammate at the far post is free. Pass!", { runs: [["keeper", [0.5, 0.42]]] }),
      to("same", 0.68, 0.8, "Tembak!", "Shoot it!", { goal: true, runs: [["keeper", [0.5, 0.4]]] }),
    ],
    lost: [
      to("wing", 0.84, 0.58, "Kiper masih di depan.", "The keeper is still up front.", { runs: [["keeper", [0.5, 0.42]]] }),
      foe(0.74, 0.64, "Bola hilang, gawang kita kosong!", "The ball is lost and our goal is empty!", danger),
      foe(0.68, 0.58, "Yang terdekat menahan, kiper lari balik.", "The nearest one delays them, the keeper runs back.", { press: 1, ...danger }),
      foe(0.64, 0.52, "Kiper sudah di gawang. Aman.", "The keeper is back in goal. Safe.", { press: 1, ...safe }),
    ],
    defend: [
      foe(0.42, 0.58, "Kiper kembali ke gawang, bertahan seperti biasa.", "The keeper is back in goal and we defend as usual."),
      foe(0.54, 0.46, "Empat lainnya rapat di tengah.", "The other four stay tight in the middle.", { press: 1 }),
      to("any", 0.5, 0.38, "Dapat bola? Kiper boleh maju lagi.", "Won it? The keeper may move up again.", safe),
    ],
  },
};

const PHASES = [
  { key: "hold", title: ["Menguasai bola", "Keeping the ball"] },
  { key: "attack", title: ["Saat menyerang", "Attacking"] },
  { key: "lost", title: ["Bola hilang", "Ball lost"] },
  { key: "defend", title: ["Saat bertahan", "Defending"] },
] as const satisfies { key: string; title: Line }[];

/** The players by where they stand, whatever their positions are called. */
function squad(home: Point[]) {
  const keeper = keeperOf(home);
  const field = home.map((_, i) => i).filter((i) => i !== keeper);
  const heights = field.map((i) => home[i][1]);
  const [bottom, top] = [Math.min(...heights), Math.max(...heights)];
  const back = field.filter((i) => home[i][1] <= bottom + 0.12);
  const front = field.filter((i) => home[i][1] >= top - 0.05 && !back.includes(i));
  const mid = field.filter((i) => !back.includes(i) && !front.includes(i));
  const wide = (i: number) => Math.abs(home[i][0] - 0.5) > 0.24;
  const first = (...lists: number[][]) => lists.find((l) => l.length > 0) ?? field;
  const kinds: Record<Exclude<Pick, "passer">, number[]> = {
    keeper: [keeper], any: field,
    back: first(back.filter((i) => !wide(i)), back),
    side: first(back.filter(wide), mid.filter((i) => wide(i) && home[i][1] < 0.6), field.filter(wide), back),
    mid: first(mid.filter((i) => !wide(i)), mid, back),
    wing: first([...mid, ...front].filter(wide), [...mid, ...back].filter(wide), front),
    front: first(front.filter((i) => !wide(i)), front, mid),
  };
  return { keeper, back, mid, front, wide, kinds };
}

/** How many of a team may leave their place to press. */
const pressers = (size: number) => (size > 9 ? 4 : size === 7 ? 2 : 3);

/** What a formation changes while the team has the ball. */
function lifts(home: Point[], ball: Point, holder: number, runs: number[]): Record<number, number> {
  const { back, mid, front, wide } = squad(home);
  const lift: Record<number, number> = {};
  if (ball[1] < 0.36) return lift;
  const sides = back.filter(wide);
  // Five at the back: both sides become wingers. Four: only the side of the ball goes
  if (back.length >= 5) for (const i of sides) lift[i] = 0.16;
  else if (back.length === 4) for (const i of sides) if ((home[i][0] < 0.5) === (ball[0] < 0.5)) lift[i] = 0.1;
  // Two forwards: the nearer one comes to the ball, the other stays up
  const pair = front.filter((i) => !wide(i));
  if (pair.length === 2 && !pair.includes(holder)) lift[Math.abs(home[pair[0]][0] - ball[0]) <= Math.abs(home[pair[1]][0] - ball[0]) ? pair[0] : pair[1]] = -0.1;
  // A defender who goes forward leaves a place for a midfielder
  const gone = runs.find((i) => back.includes(i));
  const near = mid.filter((i) => i !== holder && !runs.includes(i)).sort((a, b) => apart(home[a], home[gone ?? 0]) - apart(home[b], home[gone ?? 0]))[0];
  if (gone !== undefined && back.length <= 4 && near !== undefined) lift[near] = -0.12;
  return lift;
}

function animate(home: Point[], shape: Shape, plays: Play[]): Step[] {
  const { kinds, keeper, back } = squad(home);
  const foeHome = opponentHome(home);
  const steps: Step[] = [];
  let before: Frame | null = null;
  let holder = -1;
  let foeHolder = -1;
  for (const play of plays) {
    const ours = play.who !== "foe";
    const from: Point | null = before ? (holder >= 0 ? before.mates[holder] : before.foes[foeHolder]) : null;
    const had = holder;
    const places: Record<number, Point> = {};
    const choose = (kind: Pick, at: Point, run = false) => {
      if (kind === "passer") return had;
      // Near the line, the ball goes to somebody of that side, not across the pitch
      const near = (i: number) => Math.abs(at[0] - 0.5) < 0.25 || (home[i][0] - 0.5) * (at[0] - 0.5) > -0.02;
      const open = (list: number[]) => list.filter((i) => (run || i !== had) && !(i in places));
      const free = (list: number[]) => open(list).filter(near);
      const list = free(kinds[kind]).length ? free(kinds[kind]) : open(home.map((_, i) => i).filter((i) => i !== keeper && near(i)));
      if (list.length === 0) list.push(...open(home.map((_, i) => i)));
      const here = before?.mates ?? home;
      return list.reduce((best, i) => (apart(here[i], at) < apart(here[best], at) ? i : best), list[0]);
    };
    // Nobody appears somewhere out of nowhere
    const reach = (i: number, at: Point, most: number): Point => {
      const start = before?.mates[i];
      const far = start ? apart(start, at) : 0;
      return start && far > most ? [start[0] + ((at[0] - start[0]) * most) / far, start[1] + ((at[1] - start[1]) * most) / far] : at;
    };
    let ball = play.at;
    if (ours) {
      holder = play.who === "same" && had >= 0 ? had : choose(play.who === "same" ? "any" : play.who as Pick, play.at);
      ball = reach(holder, play.at, 0.34);
      places[holder] = ball;
    } else holder = -1;
    const runs: number[] = [];
    for (const [kind, at] of play.runs ?? []) {
      const i = choose(kind, at, true);
      if (i < 0) continue;
      places[i] = reach(i, at, 0.42);
      runs.push(i);
    }
    // The same opponent goes on with the ball unless it is a pass
    const leader: number | undefined = !ours && foeHolder >= 0 && before && apart(before.foes[foeHolder], play.at) < 0.2 ? foeHolder : undefined;
    const passer = !ours && had < 0 && leader === undefined ? foeHolder : -1;
    const passed = from && (ours ? had >= 0 && had !== holder : false);
    const goal = play.goal ? "ours" as const : undefined;
    const frame: ReturnType<typeof arrange> = arrange({
      home, foeHome, shape, ball, ours, places, press: play.press && Math.min(play.press, pressers(home.length)), before, goal, runners: runs,
      lift: ours ? lifts(home, ball, holder, runs) : undefined, row: ours && back.includes(holder) ? holder : undefined,
      lead: ours ? undefined : play.at, leader, passer: passer < 0 ? undefined : passer,
      lane: goal ? [steps.at(-1)?.ball ?? ball, IN_GOAL.ours] : passed ? [steps.at(-1)!.ball, atFeet(ball, false)] : null,
    });
    foeHolder = ours ? -1 : frame.foe;
    before = { mates: frame.mates, foes: frame.foes };
    const moving = play.who === "same" && !goal ? [holder] : [];
    steps.push({
      team: true, zone: play.zone ?? "normal", me: [0.5, 0.5], ...before, holder: ours ? holder : "foe", foe: ours ? undefined : foeHolder,
      runners: [...new Set([...moving, ...runs, ...frame.pressing])],
      ball: goal ? IN_GOAL.ours : atFeet(ours ? frame.mates[holder] : frame.foes[foeHolder], !ours),
      ...(goal ? { goal } : {}), ...(play.sign ? { sign: play.sign } : {}),
    });
  }
  return steps;
}

/** What one player does in a step, from where they stand and who has the ball. */
function duty(steps: Step[], i: number, me: number, home: Point[], labels: string[], n: 0 | 1, gameType: string | null): string {
  const { keeper, back, front } = squad(home);
  const step = steps[i];
  const line = me === keeper ? "keeper" : back.includes(me) ? "back" : front.includes(me) ? "front" : "mid";
  const x = home[me][0];
  const wide = Math.abs(x - 0.5) > 0.24;
  const side = ([["kiri", "left"], ["kanan", "right"]] as const)[x < 0.5 ? 0 : 1][n];
  const [ballX, ballY] = step.ball;
  const near = (x < 0.5) === (ballX < 0.5);
  const futsal = gameType === "futsal";
  const say = (...text: Line) => (futsal ? text[n].replace(/\bbek(?! lawan)\b/g, "teman").replace(/(?<!their )\bdefender/g, "teammate") : text[n]);
  const named = (who: number) => (futsal ? [`teman di ${labels[who].toLowerCase()}`, `teammate (${labels[who].toLowerCase()})`][n] : labels[who]);
  const next = steps[i + 1]?.holder;
  const last = steps[i - 1]?.holder;

  if (step.holder === me) {
    if (step.goal) return say("Kamu yang menyelesaikan. Tembak!", "You finish it. Shoot!");
    if (last === "foe") return say("Kamu yang merebut bola. Tenang, lihat teman dulu.", "You won the ball. Stay calm and look for a teammate.");
    if (next === me) return steps[i + 1].goal ? say("Bola di kamu dan gawang terlihat. Siap tembak.", "You have the ball and can see the goal. Get ready to shoot.") : say("Bola di kamu. Bawa maju.", "You have the ball. Take it forward.");
    if (typeof next === "number") return say(`Bola di kamu. Cari ${named(next)}, lalu oper.`, `You have the ball. Find the ${named(next)} and pass.`);
    return say("Bola di kamu. Tenang, cari teman yang kosong.", "You have the ball. Stay calm and find a free teammate.");
  }
  if (step.holder === "foe") {
    if (step.runners?.includes(me)) return say("Kamu yang dekat. Tekan yang pegang bola.", "You are close. Press whoever has the ball.");
    if (typeof last === "number") {
      if (last === me) return say("Bolamu direbut. Jangan berhenti, langsung bantu kejar.", "You lost the ball. Do not stop, help to win it back.");
      if (line !== "keeper") return say("Bola hilang. Langsung berbalik ke belakang bola.", "The ball is lost. Turn and get behind the ball.");
    }
    if (line === "keeper") return ballY < 0.45 ? say("Siap di gawang, ikuti arah bola.", "Be ready in goal and follow the ball.") : say("Atur bek di depanmu, suruh rapat.", "Direct your defenders and keep them close.");
    if (line === "back") {
      if (!wide) return ballY < 0.48 ? say("Jaga penyerang lawan di depan gawang.", "Mark their forward in front of goal.") : say("Sejajar dengan bek lain, geser ke arah bola.", "Stay level with the other defenders and shift to the ball.");
      return near ? say(`Bola di sisimu. Jaga sisi ${side}, jangan sampai dilewati.`, `The ball is on your side. Guard the ${side}, do not get beaten.`)
        : say("Bola di sisi jauh. Geser ke tengah, bantu bek lain.", "The ball is far away. Move inside and help the defenders.");
    }
    if (line === "front") return ballY > 0.55 ? say("Halangi umpan mereka ke tengah.", "Block their passes into midfield.") : say("Turun sedikit, siap menerima kalau bola didapat.", "Drop a little, ready for the ball once we win it.");
    if (wide) return near ? say(`Turun bantu bek di sisi ${side}.`, `Drop back to help the defender on the ${side}.`) : say("Merapat ke tengah, jangan tinggal di pinggir.", "Move inside, do not stay out wide.");
    return ballY < 0.48 ? say("Turun ke depan bek, tutup jalan tembak.", "Drop in front of the defenders and block the shot.") : say("Tutup jalan lewat tengah.", "Close the way through the middle.");
  }
  if (last === "foe") return say("Bola sudah kita dapat. Cari tempat kosong.", "We have the ball again. Find free space.");
  if (step.goal) return line === "front" || (line === "mid" && !wide) ? say("Maju, siap kalau bolanya memantul.", "Move up, ready for a rebound.") : say("Tetap jaga belakang, siap kalau bola direbut.", "Keep guarding the back in case they win it.");
  if (step.runners?.includes(me)) return step.mates[me][1] > 0.72 ? say("Lari masuk ke depan gawang!", "Run in front of their goal!") : say("Lari ke ruang kosong di depanmu.", "Run into the space ahead of you.");
  if (next === me) return say("Siap-siap, bola berikutnya ke kamu.", "Get ready, the next ball comes to you.");
  if (last === me) return say("Habis mengoper, bergerak lagi cari tempat kosong.", "After your pass, move again into free space.");
  if (line === "keeper") return ballY < 0.45 ? say("Siap menerima kalau teman mengoper ke belakang.", "Be ready if a teammate passes back.") : say("Maju sedikit, jaga ruang di belakang bek.", "Step up a little and guard the space behind the defenders.");
  if (line === "back") return wide ? say(`Dukung dari sisi ${side}, jangan lupa jalan pulang.`, `Support from the ${side}, and mind the way back.`)
    : say("Tetap di belakang bola, jaga dari serangan balik.", "Stay behind the ball, guard against a counter-attack.");
  if (line === "front") return ballY > 0.58 ? (gameType === "football" ? say("Lepas dari bek lawan, jangan sampai offside.", "Get away from their defender, and stay onside.") : say("Lepas dari bek lawan, cari tempat kosong.", "Get away from their defender and find space.")) : say("Tahan bek lawan di belakang, tunggu bola maju.", "Keep their defenders back and wait for the ball.");
  return wide ? (near ? say(`Buka di sisi ${side}, minta bola.`, `Open up on the ${side} and ask for the ball.`) : say(`Tetap melebar di sisi ${side}, siap dapat umpan jauh.`, `Stay wide on the ${side}, ready for a long pass.`))
    : say("Dekati bola supaya mudah dioper.", "Come close to the ball so that it is easy to pass to you.");
}

export function strategyName(strategy: Strategy | null, lang: Lang): string {
  if (!strategy || strategy === "joinfc") return lang === "id" ? "Strategi Join FC" : "Join FC tactics";
  const { name } = STYLES[strategy];
  return typeof name === "string" ? name : name[lang === "id" ? 0 : 1];
}

export function strategyAbout(strategy: Strategy | null, lang: Lang): string {
  const n = lang === "id" ? 0 : 1;
  if (!strategy || strategy === "joinfc") return ["Strategi simpel kita. Berlaku untuk semua posisi dan formasi.", "Our own simple tactics, for every position and formation."][n];
  return STYLES[strategy].about[n];
}

/** Futsal has no positions, so its players are called after where they start. */
const courtPlace = ([x, y]: Point, n: 0 | 1) =>
  (x < 0.26 ? ["Kiri", "Left"] : x > 0.74 ? ["Kanan", "Right"] : y < 0.5 ? ["Belakang", "Back"] : ["Depan", "Front"])[n];

/** The chapters for the board, and the names on the players. `mine` is the place of the player who watches. */
export function strategyChapters(positions: MatchPosition[], gameType: string | null, strategy: Strategy | null, lang: Lang, mine?: number): { chapters: Tip[]; labels: string[] } {
  const spots = layoutTeam(positions, [], gameType).spots;
  // Too few players to show a team with
  if (spots.length < 5) return { chapters: strategyTips(gameType, lang), labels: [] };
  const n = lang === "id" ? 0 : 1;
  const home = spots.map((s): Point => [s.x, s.y]);
  const futsal = gameType === "futsal";
  const labels = spots.map((s) => (futsal && s.label === "Pemain" ? courtPlace([s.x, s.y], n) : s.label));
  const me = mine !== undefined && mine >= 0 && mine < spots.length ? mine : undefined;
  const style: Phases = !strategy || strategy === "joinfc" ? (futsal ? OWN_FUTSAL : OWN) : STYLES[strategy];
  const shape = !strategy || strategy === "joinfc" ? NORMAL : STYLES[strategy].shape;
  return {
    labels,
    chapters: PHASES.map(({ key, title }) => {
      const plays = style[key].filter((m) => !m.football || gameType === "football");
      const steps = animate(home, shape, plays);
      return {
        key, title: title[n], texts: plays.map((m) => m.text[n]),
        steps: me === undefined ? steps : steps.map((s) => ({ ...s, mine: me })),
        ...(me === undefined ? {} : { duties: steps.map((_, i) => duty(steps, i, me, home, labels, n, gameType)) }),
      };
    }),
  };
}

const FOR_MINI: Strategy[] = ["joinfc", "control", "gegenpress", "tiki", "wing", "fluid", "direct", "park"];
/** The strategies to choose from for what is played. */
export function strategiesFor(gameType: string | null): Strategy[] {
  if (gameType === "futsal") return ["joinfc", ...FUTSAL_STYLES];
  if (gameType === "miniSoccer") return FOR_MINI;
  return STRATEGIES.filter((s) => !(FUTSAL_STYLES as readonly string[]).includes(s));
}

/** Strategies that fit the players of a formation. */
export function suitedStrategies(positions: MatchPosition[], gameType: string | null = "football"): Strategy[] {
  if (gameType === "futsal") {
    const heights = layoutTeam(positions, [], gameType).spots.map((s) => s.y).sort((a, b) => a - b).slice(1);
    if (heights.length < 4) return [];
    if (heights[3] - heights[0] < 0.2) return ["rotation", "powerplay"];
    return heights[1] - heights[0] < 0.05 ? ["fullpress", "lowblock"] : ["pivot", "lowblock"];
  }
  const count = (...roles: string[]) => positions.filter((p) => roles.includes(roleOf(p) ?? "")).reduce((sum, p) => sum + p.perTeam, 0);
  const inner = count("cdm", "cm", "cam");
  const wingers = count("rw", "lw") > 0;
  const sides = wingers || count("rm", "lm") > 0;
  const fullbacks = count("rb", "lb", "rwb", "lwb") > 0;
  const strikers = count("st", "cf");
  const centreBacks = count("cb");
  if (gameType === "miniSoccer") {
    if (wingers) return ["wing", "gegenpress"];
    if (strikers >= 2) return ["direct", "gegenpress"];
    const holding = count("cdm") > 0;
    return (holding && count("cam") > 0) || (!fullbacks && (holding || inner >= 2)) ? ["tiki", "control"] : ["control", "fluid", "park"];
  }
  const fits: Partial<Record<Strategy, boolean>> = {
    control: inner >= 3 && centreBacks < 3,
    gegenpress: count("rw", "lw", "cam", "st", "cf") >= 3 && centreBacks < 3,
    tiki: inner >= 3 && centreBacks < 3 && strikers === 1,
    vertical: inner >= 4,
    wing: sides && fullbacks && centreBacks < 3,
    route: strikers >= 2,
    fluid: wingers || (strikers === 1 && count("cam") > 0),
    direct: strikers >= 2 || (wingers && count("cdm") >= 2),
    catenaccio: centreBacks >= 3,
    park: (centreBacks >= 3 && fullbacks) || (count("rm", "lm") > 0 && strikers === 1 && count("cam") === 0) || (count("cdm") >= 2 && count("rm", "lm") > 0),
  };
  return STRATEGIES.filter((s) => s !== "joinfc" && fits[s]);
}
