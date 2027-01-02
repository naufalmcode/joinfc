// Styles of play for a whole team, animated from the places of its formation.
// Pure functions only, no "@/" imports, so the tests can load this file.
import { roleOf } from "./formations.ts";
import { apart, arrange, atFeet, IN_GOAL, keeperOf, kickOff, NORMAL, opponentHome, type Frame, type Shape } from "./match-engine.ts";
import { layoutTeam } from "./pitch-layout.ts";
import { LOFTED, passKind, type PassKind } from "./passes.ts";
import type { Point, Step } from "./position-guide.ts";
import { strategyTips, type Tip } from "./strategy-guide.ts";
import type { MatchPosition } from "./team-split.ts";

/** The club's own tactics first, then the styles known from Football Manager. */
export const STRATEGIES = ["joinfc", "control", "gegenpress", "tiki", "vertical", "wing", "route", "fluid", "direct", "catenaccio", "park"] as const;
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
  /** Passed on at once, while the sentence before is still there. */
  quick?: boolean;
  /** How the ball gets there, when the places alone do not tell. */
  by?: PassKind;
  zone?: Step["zone"];
  sign?: string;
  /** Only where offside exists. */
  football?: boolean;
}
interface Phases { hold: Play[]; attack: Play[]; lost: Play[]; defend: Play[] }
interface Style extends Phases {
  /** Attacking with two forwards, and without anybody wide in front of the defence. */
  pair?: Play[]; narrow?: Play[];
  name: string | Line; shape: Shape;
  /** Attacks while the opponents are still far up the pitch. */
  counter?: boolean }

type Extra = Omit<Play, "who" | "at" | "text">;
const to = (who: Pick | "same", x: number, y: number, id: string, en: string, extra: Extra = {}): Play => ({ who, at: [x, y], text: [id, en], ...extra });
const foe = (x: number, y: number, id: string, en: string, extra: Extra = {}): Play => ({ who: "foe", at: [x, y], text: [id, en], ...extra });
/** Quick short passes, each to whoever is nearest to the place. */
const quick = (...places: Point[]): Play[] => places.map((at) => ({ who: "any", at, text: ["", ""], quick: true, by: "short" }));
const danger: Extra = { zone: "danger" };
const safe: Extra = { zone: "safe" };

/** The club's own rules, played by the whole team. */
const OWN: Phases = {
  hold: [
    to("back", 0.38, 0.3, "Yang pegang bola angkat kepala, cari teman yang kosong.", "Whoever has the ball looks up for a teammate who is free."),
    ...quick([0.62, 0.3]),
    to("side", 0.88, 0.4, "Yang lain cari ruang kosong supaya gampang dioper.", "The others find free space so that it is easy to pass to them."),
    ...quick([0.66, 0.44]),
    to("mid", 0.5, 0.48, "Utamakan umpan pendek. Lebih gampang sampai.", "Short passes first. They arrive more easily."),
    ...quick([0.34, 0.44], [0.4, 0.32]),
    to("mid", 0.38, 0.5, "Habis mengoper, bergerak lagi dan bantu teman.", "After a pass, move again and help your teammate."),
    ...quick([0.56, 0.5]),
  ],
  attack: [
    to("back", 0.4, 0.32, "Maju bareng dengan umpan pendek. Jangan selalu umpan jauh.", "Go forward together with short passes, not always long ones."),
    ...quick([0.38, 0.46], [0.54, 0.5]),
    to("wing", 0.88, 0.66, "Ada teman jauh yang kosong dan pede? Umpan jauh, gas aja!", "Somebody far away is free and you feel confident? Play it long!", { by: "long" }),
    to("same", 0.86, 0.72, "Awas offside! Yang depan tunggu sejajar bek lawan. Wasit cuma 1, bisa salah.", "Mind offside: forwards wait level with their defence. The 1 referee can be wrong.", { football: true }),
    to("mid", 0.66, 0.66, "Balik ke tengah. Depan terbuka? Boleh coba dari jauh.", "Back to the middle. Open ahead? Try one from far."),
    ...quick([0.52, 0.68]),
    to("same", 0.52, 0.7, "Tembak! Tidak gol juga tidak apa-apa.", "Shoot! No goal is no problem.", { goal: true }),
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

const STYLES: Record<Exclude<Strategy, "joinfc">, Style> = {
  control: {
    name: "Control Possession",
    shape: { width: 1.08, up: 0.05, length: 0.36 },
    hold: [
      to("back", 0.38, 0.32, "Bek saling oper. Tidak perlu maju kalau belum ada celah.", "Defenders pass to each other. No need to go forward without a gap."),
      ...quick([0.62, 0.32]),
      to("side", 0.9, 0.42, "Pindahkan bola pelan-pelan, pancing lawan keluar.", "Move the ball calmly and lure them out."),
      ...quick([0.64, 0.46]),
      to("mid", 0.42, 0.46, "Geser ke sisi lain supaya lawan ikut bergeser.", "Move it to the other side so that they have to shift."),
      ...quick([0.12, 0.44]),
      to("back", 0.36, 0.32, "Kembali ke belakang. Lawan lari terus, kita hemat tenaga.", "Back again. They keep running, we save energy."),
      ...quick([0.6, 0.32]),
    ],
    attack: [
      to("back", 0.38, 0.32, "Mulai dari bek. Semua melebar supaya lapangan jadi luas.", "Start from the back. Everyone spreads out to make the pitch big."),
      ...quick([0.62, 0.34]),
      to("side", 0.9, 0.48, "Coba sisi kanan. Tertutup? Jangan dipaksa.", "Try the right. Closed down? Do not force it."),
      ...quick([0.66, 0.5]),
      to("mid", 0.44, 0.52, "Pindahkan ke sisi lain. Lawan harus lari lagi.", "Move it to the other side. They have to run again."),
      ...quick([0.14, 0.62]),
      to("mid", 0.36, 0.58, "Balik ke tengah dengan sabar, tunggu celahnya.", "Patiently back to the middle, wait for the gap."),
      ...quick([0.52, 0.62]),
      to("front", 0.58, 0.8, "Umpan terobosan lewat celah antara bek lawan!", "Through ball between their defenders!", { by: "through" }),
      to("same", 0.57, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    pair: [
      to("back", 0.4, 0.34, "Mulai dari bek. Semua melebar supaya lapangan jadi luas.", "Start from the back. Everyone spreads out to make the pitch big."),
      ...quick([0.62, 0.34]),
      to("side", 0.9, 0.46, "Coba satu sisi dulu. Tidak usah buru-buru.", "Try one side first. No need to hurry."),
      ...quick([0.62, 0.5], [0.42, 0.52]),
      to("front", 0.36, 0.66, "Satu penyerang turun menjemput. Bek lawan ikut tertarik.", "One forward drops to fetch it. Their defender is drawn along.", { runs: [["front", [0.64, 0.74]]] }),
      to("mid", 0.48, 0.56, "Balikkan ke tengah. Penyerang kedua sudah lepas.", "Back to the middle. The second forward is free now."),
      to("front", 0.64, 0.8, "Umpan terobosan lewat celah antara bek lawan!", "Through ball between their defenders!", { by: "through" }),
      to("same", 0.6, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    narrow: [
      to("back", 0.4, 0.32, "Mulai dari bek. Tunggu lawan keluar.", "Start from the back. Wait for them to come out."),
      ...quick([0.6, 0.32]),
      to("side", 0.9, 0.44, "Bek sisi membuka lapangan, karena tidak ada pemain sisi di depan.", "The full-back makes the pitch wide, as nobody else is out there."),
      ...quick([0.66, 0.48]),
      to("mid", 0.46, 0.5, "Lawan bergeser ke pinggir. Kita balik ke tengah!", "They shift to the side. We go back to the middle!"),
      ...quick([0.36, 0.56], [0.52, 0.6]),
      to("front", 0.48, 0.78, "Umpan terobosan lewat celah antara bek lawan!", "Through ball between their defenders!", { by: "through" }),
      to("same", 0.5, 0.83, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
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
    shape: { width: 0.92, up: 0.1, length: 0.34 },
    hold: [
      to("back", 0.4, 0.38, "Bek ikut naik supaya jarak antar pemain dekat.", "Defenders move up too, so the team stays close."),
      ...quick([0.6, 0.4]),
      to("mid", 0.56, 0.52, "Tahan bola sebentar saja, lalu cari jalan ke depan.", "Keep the ball only briefly, then look forward."),
      ...quick([0.42, 0.52]),
      to("back", 0.42, 0.4, "Tertutup? Balik ke bek yang sudah ikut naik.", "Blocked? Back to a defender who has moved up."),
      ...quick([0.6, 0.42]),
    ],
    attack: [
      to("back", 0.42, 0.38, "Main cepat dan maju bersama-sama.", "Play fast and move up together."),
      ...quick([0.5, 0.52]),
      to("wing", 0.82, 0.74, "Umpan terobosan ke sayap, jangan lama pegang bola.", "Through ball to the winger, do not hold the ball.", { by: "through", runs: [["front", [0.5, 0.78]]] }),
      to("front", 0.56, 0.82, "Umpan silang datar sebelum lawan siap.", "Low cross before they are ready.", { by: "lowCross" }),
      to("same", 0.55, 0.85, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    pair: [
      to("back", 0.42, 0.38, "Main cepat dan maju bersama-sama.", "Play fast and move up together."),
      ...quick([0.48, 0.5]),
      to("front", 0.38, 0.64, "Langsung ke penyerang pertama.", "Straight to the first forward."),
      to("front", 0.62, 0.8, "Umpan terobosan ke penyerang kedua yang lari!", "Through ball to the second forward, who runs!", { by: "through" }),
      to("same", 0.58, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    narrow: [
      to("back", 0.42, 0.38, "Main cepat dan maju bersama-sama.", "Play fast and move up together."),
      ...quick([0.42, 0.5]),
      to("mid", 0.56, 0.58, "Satu operan lagi di tengah.", "One more pass in the middle."),
      to("front", 0.48, 0.8, "Umpan terobosan lewat celah antara bek lawan!", "Through ball between their defenders!", { by: "through" }),
      to("same", 0.5, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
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
    shape: { width: 0.8, up: 0.08, length: 0.34 },
    hold: [
      to("back", 0.42, 0.34, "Berdiri berdekatan. Selalu ada dua pilihan umpan.", "Stand close together. There are always two passes."),
      ...quick([0.6, 0.34], [0.52, 0.46]),
      to("mid", 0.38, 0.5, "Oper pendek, satu dua sentuhan.", "Short passes, one or two touches."),
      ...quick([0.52, 0.56], [0.62, 0.48], [0.48, 0.44]),
      to("any", 0.34, 0.5, "Habis oper, pindah tempat supaya segitiganya tetap ada.", "After a pass, move so that the triangle stays."),
      ...quick([0.46, 0.58], [0.6, 0.54], [0.54, 0.42]),
      to("back", 0.42, 0.34, "Jalan tertutup? Balik ke bek, mulai lagi.", "Blocked? Go back to a defender and start again."),
      ...quick([0.58, 0.36], [0.5, 0.48]),
    ],
    attack: [
      to("back", 0.42, 0.32, "Mulai pendek dari belakang, semua berdekatan.", "Start short from the back, everyone close together."),
      ...quick([0.6, 0.34], [0.52, 0.45]),
      to("any", 0.34, 0.46, "Segitiga: yang pegang bola selalu punya 2 pilihan.", "Triangles: whoever has the ball always has 2 options."),
      ...quick([0.18, 0.52], [0.36, 0.56]),
      to("any", 0.54, 0.54, "Satu dua sentuhan, oper, lalu pindah tempat.", "One or two touches, pass, then move."),
      ...quick([0.72, 0.56], [0.84, 0.64]),
      to("any", 0.64, 0.64, "Lawan capek mengejar bola. Kita maju bersama.", "They tire from chasing the ball. We move up together."),
      ...quick([0.46, 0.64], [0.24, 0.7]),
      to("any", 0.62, 0.71, "Sudah di depan kotak penalti. Oper terus sampai ada celah.", "At the edge of the box. Keep passing until there is a gap.", { by: "short" }),
      ...quick([0.48, 0.71], [0.34, 0.74]),
      to("front", 0.53, 0.78, "Celahnya terbuka! Terima di depan kotak penalti.", "There is the gap! Receive it at the edge of the box.", { by: "short" }),
      to("same", 0.53, 0.79, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    pair: [
      to("back", 0.42, 0.32, "Mulai pendek dari belakang, semua berdekatan.", "Start short from the back, everyone close together."),
      ...quick([0.6, 0.34], [0.52, 0.45]),
      to("any", 0.38, 0.5, "Segitiga: yang pegang bola selalu punya 2 pilihan.", "Triangles: whoever has the ball always has 2 options."),
      ...quick([0.52, 0.55], [0.64, 0.5]),
      to("front", 0.6, 0.66, "Penyerang jadi tembok: terima, langsung balikkan.", "A forward is the wall: receive and give it straight back.", { by: "short" }),
      ...quick([0.5, 0.57], [0.3, 0.6]),
      to("any", 0.18, 0.64, "Sisi ikut membantu, supaya lawan melebar.", "The side helps too, so that they spread out.", { by: "short" }),
      ...quick([0.36, 0.69], [0.5, 0.65]),
      to("any", 0.62, 0.71, "Sudah di depan kotak penalti. Oper terus sampai ada celah.", "At the edge of the box. Keep passing until there is a gap.", { by: "short" }),
      ...quick([0.48, 0.71], [0.34, 0.74]),
      to("front", 0.53, 0.78, "Celahnya terbuka! Terima di depan kotak penalti.", "There is the gap! Receive it at the edge of the box.", { by: "short" }),
      to("same", 0.53, 0.79, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    narrow: [
      to("back", 0.58, 0.32, "Mulai pendek dari belakang, semua berdekatan.", "Start short from the back, everyone close together."),
      ...quick([0.42, 0.34], [0.5, 0.45]),
      to("any", 0.62, 0.5, "Segitiga di tengah. Lawan ikut merapat.", "A triangle in the middle. They close in too."),
      ...quick([0.5, 0.56], [0.38, 0.5]),
      to("side", 0.2, 0.58, "Sisi jadi kosong. Bek sisi ikut mengoper.", "The side is open. The full-back joins the passing."),
      ...quick([0.36, 0.62], [0.5, 0.6]),
      to("any", 0.64, 0.62, "Pindah ke sisi lain, tetap umpan pendek.", "To the other side, still with short passes.", { by: "short" }),
      ...quick([0.8, 0.64], [0.64, 0.68]),
      to("any", 0.62, 0.71, "Sudah di depan kotak penalti. Oper terus sampai ada celah.", "At the edge of the box. Keep passing until there is a gap.", { by: "short" }),
      ...quick([0.48, 0.71], [0.34, 0.74]),
      to("front", 0.53, 0.78, "Celahnya terbuka! Terima di depan kotak penalti.", "There is the gap! Receive it at the edge of the box.", { by: "short" }),
      to("same", 0.53, 0.79, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    lost: [
      to("mid", 0.44, 0.5, "Kita main umpan pendek di daerah lawan.", "We pass short in their half."),
      ...quick([0.56, 0.54], [0.48, 0.62]),
      foe(0.54, 0.67, "Umpan terpotong.", "A pass is cut out.", danger),
      foe(0.55, 0.65, "Karena berdekatan, tiga orang bisa langsung menekan.", "Being close together, three players can press at once.", { press: 3 }),
      to("any", 0.52, 0.59, "Bola didapat lagi, lanjut umpan pendek.", "We have it again, back to short passes.", safe),
      ...quick([0.4, 0.56], [0.52, 0.5]),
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
    shape: { width: 0.74, up: 0.03, length: 0.34 },
    hold: [
      to("back", 0.4, 0.33, "Bek menunggu teman di tengah kosong.", "The defender waits until a midfielder is free."),
      ...quick([0.58, 0.34]),
      to("mid", 0.5, 0.48, "Oper ke tengah, langsung lihat ke depan.", "Pass into midfield and look forward at once."),
      ...quick([0.42, 0.56]),
      to("mid", 0.56, 0.54, "Belum ada jalan? Oper pendek lagi, tetap di tengah.", "No way yet? Another short pass, staying in the middle."),
      ...quick([0.48, 0.44], [0.58, 0.48]),
    ],
    attack: [
      to("back", 0.42, 0.33, "Semua merapat ke tengah.", "Everyone moves towards the middle."),
      ...quick([0.56, 0.35]),
      to("mid", 0.5, 0.48, "Oper pendek, tapi arahnya selalu ke depan.", "Short passes, but always going forward."),
      ...quick([0.44, 0.57]),
      to("front", 0.52, 0.68, "Depan menerima, langsung balikkan. Satu-dua!", "The forward receives and gives it straight back. One-two!"),
      ...quick([0.58, 0.59]),
      to("front", 0.48, 0.8, "Umpan terobosan lewat tengah.", "A through ball down the middle.", { by: "through" }),
      to("same", 0.5, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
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
    shape: { width: 1.12, up: 0, length: 0.38 },
    hold: [
      to("back", 0.6, 0.32, "Semua melebar. Lihat sisi mana yang kosong.", "Everyone spreads out. See which side is free."),
      to("mid", 0.5, 0.46, "Pancing lawan ke tengah dulu.", "Draw them into the middle first."),
      ...quick([0.62, 0.48]),
      to("side", 0.91, 0.46, "Sekarang sisi luar kosong. Oper ke samping!", "Now the outside is free. Pass it wide!"),
    ],
    attack: [
      to("back", 0.58, 0.32, "Cari sisi yang kosong. Pemain sisi berdiri selebar mungkin.", "Find the free side. Wide players stand as wide as they can."),
      ...quick([0.64, 0.44]),
      to("side", 0.9, 0.48, "Bola ke samping!", "Ball to the side!"),
      to("wing", 0.89, 0.64, "Oper ke depan, tetap di pinggir.", "Pass it up the line, staying wide."),
      to("same", 0.76, 0.68, "Sayap masuk ke dalam. Teman di belakangnya menyusul lewat luar!", "The winger goes inside. The teammate behind overlaps outside!", { runs: [["side", [0.93, 0.72]]] }),
      to("side", 0.93, 0.8, "Oper ke yang menyusul di luar.", "Pass it to the one overlapping.", { by: "short", runs: [["front", [0.5, 0.78]]] }),
      to("front", 0.5, 0.83, "Umpan silang lambung, lewat di atas bek lawan!", "High cross, over their defenders!", { by: "highCross" }),
      to("same", 0.5, 0.86, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    pair: [
      to("back", 0.44, 0.33, "Pancing lawan ke tengah dulu.", "Draw them into the middle first."),
      ...quick([0.44, 0.46], [0.58, 0.48]),
      to("wing", 0.9, 0.58, "Lempar ke sisi yang kosong.", "Send it to the open side."),
      to("same", 0.91, 0.77, "Bawa maju. Dua penyerang lari ke dua tiang.", "Take it forward. Two forwards run to both posts.", { runs: [["front", [0.38, 0.79]], ["front", [0.6, 0.78]]] }),
      to("front", 0.4, 0.83, "Umpan silang lambung ke tiang jauh!", "High cross to the far post!", { by: "highCross" }),
      to("same", 0.43, 0.86, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    narrow: [
      to("mid", 0.6, 0.46, "Tidak ada sayap, jadi bek sisi yang naik.", "No wingers, so the full-back goes up.", { runs: [["side", [0.91, 0.54]]] }),
      to("side", 0.91, 0.62, "Oper ke bek sisi yang sudah lari.", "Pass to the full-back, who is already running."),
      to("same", 0.92, 0.78, "Bawa maju sampai dekat ujung.", "Take it forward, close to the end.", { runs: [["front", [0.5, 0.79]]] }),
      to("front", 0.48, 0.83, "Umpan silang lambung, lewat di atas bek lawan!", "High cross, over their defenders!", { by: "highCross" }),
      to("same", 0.5, 0.86, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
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
    shape: { width: 0.95, up: 0, length: 0.42 },
    hold: [
      to("back", 0.42, 0.26, "Tidak lama-lama pegang bola di belakang.", "Do not keep the ball at the back for long."),
      to("keeper", 0.5, 0.08, "Ditekan? Balikkan ke kiper, siapkan tendangan jauh.", "Under pressure? Back to the keeper, ready for a long kick."),
      to("back", 0.6, 0.24, "Depan belum siap? Oper ke bek lain dulu.", "Forwards not ready? Use another defender first."),
    ],
    attack: [
      to("keeper", 0.5, 0.1, "Kiper pegang bola. Tidak perlu lewat tengah.", "The keeper has it. No need to go through midfield."),
      to("front", 0.5, 0.6, "Umpan jauh melewati semua orang, ke depan yang kuat duel.", "Long ball over everybody, to a forward who is strong in duels.", { by: "long" }),
      to("mid", 0.44, 0.53, "Bola pantul jatuh ke tengah. Teman maju merebut!", "The second ball drops into midfield. Move up and win it!"),
      to("front", 0.58, 0.8, "Terobosan lambung ke belakang bek lawan.", "Lifted ball behind their defence.", { by: "lob" }),
      to("same", 0.56, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    pair: [
      to("keeper", 0.5, 0.1, "Kiper pegang bola. Tidak perlu lewat tengah.", "The keeper has it. No need to go through midfield."),
      to("front", 0.38, 0.62, "Umpan jauh melewati semua orang. Satu penyerang berduel.", "Long ball over everybody. One forward fights for it.", { by: "long", runs: [["front", [0.62, 0.68]]] }),
      to("front", 0.62, 0.8, "Umpan terobosan ke penyerang yang satu lagi.", "Through ball to the other forward.", { by: "through" }),
      to("same", 0.58, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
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
    counter: true,
    shape: { width: 0.98, up: -0.03, length: 0.34 },
    hold: [
      to("back", 0.44, 0.24, "Baru dapat bola? Tenangkan dulu sebentar.", "Just won the ball? Calm it down for a moment."),
      to("mid", 0.46, 0.38, "Lawan masih maju? Siap-siap lari. Kalau tidak, tahan bolanya.", "Are they still pushed up? Get ready to run. If not, keep the ball."),
      to("side", 0.89, 0.42, "Buka ke samping supaya lawan ikut melebar.", "Open up to the side so that they spread out."),
    ],
    attack: [
      foe(0.48, 0.42, "Lawan sedang maju ramai-ramai.", "They are coming forward with many.", { press: 2 }),
      to("any", 0.46, 0.35, "Bola direbut! Belakang mereka kosong.", "We win it! Their back is open."),
      to("wing", 0.82, 0.56, "Umpan cepat ke sisi yang lari.", "A quick pass to the one running wide.", { runs: [["front", [0.5, 0.64]]] }),
      to("same", 0.8, 0.76, "Tiga atau empat orang lari bareng ke ruang kosong.", "Three or four run together into the space.", { runs: [["front", [0.5, 0.79]], ["mid", [0.36, 0.66]]] }),
      to("front", 0.56, 0.82, "Umpan silang datar ke depan gawang.", "Low cross in front of goal.", { by: "lowCross" }),
      to("same", 0.55, 0.85, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    pair: [
      foe(0.48, 0.42, "Lawan sedang maju ramai-ramai.", "They are coming forward with many.", { press: 2 }),
      to("any", 0.46, 0.35, "Bola direbut! Belakang mereka kosong.", "We win it! Their back is open."),
      to("front", 0.38, 0.6, "Langsung ke penyerang. Dia menahan sebentar.", "Straight to a forward, who holds it for a moment."),
      to("mid", 0.5, 0.54, "Balikkan ke teman yang ikut lari.", "Back to a teammate who runs along.", { runs: [["front", [0.64, 0.72]]] }),
      to("front", 0.64, 0.8, "Umpan terobosan lewat celah antara bek lawan!", "Through ball between their defenders!", { by: "through" }),
      to("same", 0.6, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    narrow: [
      foe(0.48, 0.42, "Lawan sedang maju ramai-ramai.", "They are coming forward with many.", { press: 2 }),
      to("any", 0.46, 0.35, "Bola direbut! Belakang mereka kosong.", "We win it! Their back is open."),
      to("mid", 0.54, 0.5, "Umpan pendek ke tengah, semua ikut lari.", "Short pass into the middle, everyone runs.", { by: "short", runs: [["front", [0.5, 0.68]]] }),
      to("front", 0.5, 0.8, "Umpan terobosan lewat celah antara bek lawan!", "Through ball between their defenders!", { by: "through" }),
      to("same", 0.5, 0.84, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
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
    counter: true,
    shape: { width: 0.95, up: -0.04, length: 0.4 },
    hold: [
      to("keeper", 0.5, 0.08, "Kiper pegang bola, lihat dulu ke depan.", "The keeper has the ball and looks ahead first."),
      to("back", 0.42, 0.22, "Depan belum siap? Tahan sebentar di bek.", "Forwards not ready? Keep it at the back for a moment."),
      to("back", 0.6, 0.24, "Pindahkan ke bek lain sambil menunggu yang depan lari.", "Move it to another defender while the forwards get going."),
    ],
    attack: [
      foe(0.46, 0.4, "Lawan sedang naik semua.", "They are all pushed up.", { press: 2 }),
      to("any", 0.44, 0.32, "Bola direbut di belakang.", "The ball is won at the back."),
      to("front", 0.55, 0.72, "Terobosan lambung ke ruang kosong di belakang mereka.", "Lifted ball into the space behind them.", { by: "lob" }),
      to("same", 0.55, 0.82, "Depan adu lari dengan bek lawan.", "The forward races their defenders."),
      to("same", 0.55, 0.86, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
    ],
    pair: [
      foe(0.46, 0.4, "Lawan sedang naik semua.", "They are all pushed up.", { press: 2 }),
      to("any", 0.44, 0.32, "Bola direbut di belakang.", "The ball is won at the back."),
      to("front", 0.64, 0.72, "Terobosan lambung. Satu turun menarik bek, satu lari ke belakangnya.", "Lifted ball. One drops and draws a defender, one runs behind.", { by: "lob", runs: [["front", [0.36, 0.58]]] }),
      to("same", 0.6, 0.82, "Depan adu lari dengan bek lawan.", "The forward races their defenders."),
      to("same", 0.57, 0.86, "Tembak! Bola masuk ke jaring.", "Shoot! Into the net.", { goal: true }),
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
    shape: { width: 0.9, up: -0.05, length: 0.34 },
    hold: [
      to("back", 0.42, 0.22, "Oper aman di belakang, biar waktu berjalan.", "Safe passes at the back while the clock runs."),
      to("side", 0.88, 0.32, "Ke samping kalau tengah ramai.", "Go wide when the middle is crowded."),
      to("back", 0.6, 0.22, "Tertutup? Balik lagi ke belakang.", "Closed down? Back again."),
      to("keeper", 0.5, 0.08, "Ragu? Kembali ke kiper.", "In doubt? Back to the keeper."),
    ],
    attack: [
      to("back", 0.45, 0.26, "Main pelan dan jangan ambil risiko.", "Play slowly and take no risks."),
      to("front", 0.52, 0.6, "Umpan jauh ke depan, cukup 2 atau 3 orang yang maju.", "Long ball forward; only 2 or 3 go with it.", { by: "long" }),
      to("same", 0.54, 0.76, "Yang lain tetap di belakang.", "The others stay at the back."),
      to("same", 0.54, 0.8, "Kesempatannya sedikit, jadi manfaatkan. Bola mati juga!", "Chances are few, so use them. Set pieces too!", { goal: true }),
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
    shape: { width: 0.85, up: -0.1, length: 0.28 },
    hold: [
      to("keeper", 0.5, 0.08, "Kiper tidak buru-buru, semua rapikan posisi.", "The keeper takes time while everyone gets in place."),
      to("side", 0.88, 0.28, "Bawa bola ke pinggir, jauh dari gawang kita.", "Take the ball to the side, away from our goal."),
      to("back", 0.6, 0.2, "Balik lagi ke belakang, biar waktu berjalan.", "Back again, and let the clock run."),
    ],
    attack: [
      to("back", 0.45, 0.2, "Dapat bola? Jangan main di depan gawang sendiri.", "Won it? Do not play in front of your own goal."),
      to("front", 0.56, 0.54, "Buang jauh lewat atas. Satu orang di depan mengejar bolanya.", "Clear it long and high. One player up front chases the ball.", { by: "long" }),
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

/** Two forwards, somebody wide in front of the defence, or neither. */
export function familyOf(home: Point[]): "wide" | "pair" | "narrow" {
  const { mid, front, wide } = squad(home);
  return front.filter((i) => !wide(i)).length >= 2 ? "pair" : [...mid, ...front].some((i) => Math.abs(home[i][0] - 0.5) > 0.33) ? "wide" : "narrow";
}
const attackOf = (style: Phases & Partial<Style>, home: Point[]) => {
  const family = familyOf(home);
  return (family === "wide" ? undefined : style[family]) ?? style.attack;
};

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

function animate(home: Point[], shape: Shape, plays: Play[], counter = false): Step[] {
  const { kinds, keeper, back } = squad(home);
  const foeHome = opponentHome(home);
  const steps: Step[] = [];
  const opening = kickOff(home, foeHome);
  let before: Frame | null = null;
  let holder = -1;
  /** Who passed to the one with the ball. */
  let giver = -1;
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
      // A quick pass goes on to a third player, which makes the triangle
      const third = (list: number[]) => (kind === "any" && !run && list.some((i) => i !== giver && apart((before?.mates ?? home)[i], at) < 0.42) ? list.filter((i) => i !== giver) : list);
      const free = (list: number[]) => open(list).filter(near);
      const list = free(kinds[kind]).length ? free(kinds[kind]) : open(home.map((_, i) => i).filter((i) => i !== keeper && near(i)));
      if (list.length === 0) list.push(...open(home.map((_, i) => i)));
      const here = before?.mates ?? home;
      return third(list).reduce((best, i) => (best < 0 || apart(here[i], at) < apart(here[best], at) ? i : best), -1);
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
      if (holder !== had) giver = had;
    } else holder = giver = -1;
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
    const start = steps.at(-1)?.ball ?? ball;
    const pass = passed ? play.by ?? passKind(start, ball)
      : !ours && from && had < 0 && foeHolder >= 0 ? passKind([1 - start[0], 1 - start[1]], [1 - ball[0], 1 - ball[1]]) : undefined;
    const goal = play.goal ? "ours" as const : undefined;
    const frame: ReturnType<typeof arrange> = arrange({
      home, foeHome, shape, ball, ours, places, press: play.press && Math.min(play.press, pressers(home.length)), before, goal, runners: runs, late: counter && ours,
      lift: ours ? lifts(home, ball, holder, runs) : undefined, row: ours && back.includes(holder) ? holder : undefined,
      lead: ours ? undefined : play.at, leader, passer: passer < 0 ? undefined : passer,
      lane: goal ? [steps.at(-1)?.ball ?? ball, IN_GOAL.ours] : passed && !LOFTED.includes(pass!) ? [steps.at(-1)!.ball, atFeet(ball, false)] : null,
    });
    foeHolder = ours ? -1 : frame.foe;
    before = { mates: frame.mates, foes: frame.foes };
    const moving = play.who === "same" && !goal ? [holder] : [];
    steps.push({
      team: true, zone: play.zone ?? "normal", me: [0.5, 0.5], ...before, holder: ours ? holder : "foe", foe: ours ? undefined : foeHolder,
      runners: [...new Set([...moving, ...runs, ...frame.pressing])],
      ball: goal ? IN_GOAL.ours : atFeet(ours ? frame.mates[holder] : frame.foes[foeHolder], !ours),
      ...(pass ? { pass } : {}), ...(goal ? { goal } : {}), ...(play.sign ? { sign: play.sign } : {}),
      ...(play.quick ? { quick: true } : {}), ...(steps.length === 0 ? { start: [...opening.mates, ...opening.foes] } : {}),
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
  const say = (...text: Line) => text[n];
  const next = steps[i + 1]?.holder;
  const last = steps[i - 1]?.holder;

  if (step.holder === me) {
    if (step.goal) return say("Kamu yang menyelesaikan. Tembak!", "You finish it. Shoot!");
    if (last === "foe") return say("Kamu yang merebut bola. Tenang, lihat teman dulu.", "You won the ball. Stay calm and look for a teammate.");
    if (next === me) return steps[i + 1].goal ? say("Bola di kamu dan gawang terlihat. Siap tembak.", "You have the ball and can see the goal. Get ready to shoot.") : say("Bola di kamu. Bawa maju.", "You have the ball. Take it forward.");
    if (typeof next === "number") return say(`Bola di kamu. Cari ${labels[next]}, lalu oper.`, `You have the ball. Find the ${labels[next]} and pass.`);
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

/** How the team stands in a strategy. */
export const strategyShape = (strategy: Strategy | null): Shape => (!strategy || strategy === "joinfc" ? NORMAL : STYLES[strategy].shape);

export function strategyName(strategy: Strategy | null, lang: Lang): string {
  if (!strategy || strategy === "joinfc") return lang === "id" ? "Strategi Join FC" : "Join FC tactics";
  const { name } = STYLES[strategy];
  return typeof name === "string" ? name : name[lang === "id" ? 0 : 1];
}

/** The chapters for the board, and the names on the players. `mine` is the place of the player who watches. */
export function strategyChapters(positions: MatchPosition[], gameType: string | null, strategy: Strategy | null, lang: Lang, mine?: number): { chapters: Tip[]; labels: string[] } {
  const spots = layoutTeam(positions, [], gameType).spots;
  // Too few players to show a team with
  if (spots.length < 5) return { chapters: strategyTips(gameType, lang), labels: [] };
  const n = lang === "id" ? 0 : 1;
  const home = spots.map((s): Point => [s.x, s.y]);
  const labels = spots.map((s) => s.label);
  const me = mine !== undefined && mine >= 0 && mine < spots.length ? mine : undefined;
  const style: Phases = !strategy || strategy === "joinfc" ? OWN : STYLES[strategy];
  const shape = strategyShape(strategy);
  return {
    labels,
    chapters: PHASES.map(({ key, title }) => {
      const plays = (key === "attack" ? attackOf(style, home) : style[key]).filter((m) => !m.football || gameType === "football");
      const steps = animate(home, shape, plays, key === "attack" && "counter" in style);
      /** The steps of the sentence that step `i` belongs to. */
      const together = (i: number) => {
        let [from, to] = [i, i];
        while (steps[from].quick) from--;
        while (steps[to + 1]?.quick) to++;
        return steps.map((_, j) => j).slice(from, to + 1);
      };
      return {
        key, title: title[n], texts: plays.map((_, i) => plays[together(i)[0]].text[n]),
        steps: me === undefined ? steps : steps.map((s) => ({ ...s, mine: me })),
        ...(me === undefined ? {} : { duties: steps.map((_, i) => duty(steps, together(i).find((j) => steps[j].holder === me) ?? together(i)[0], me, home, labels, n, gameType)) }),
      };
    }),
  };
}

const FOR_MINI: Strategy[] = ["joinfc", "control", "gegenpress", "tiki", "wing", "fluid", "direct", "park"];
/** The strategies to choose from for what is played. */
export function strategiesFor(gameType: string | null): Strategy[] {
  return gameType === "miniSoccer" ? FOR_MINI : [...STRATEGIES];
}

/** Strategies that fit the players of a formation. */
export function suitedStrategies(positions: MatchPosition[], gameType: string | null = "football"): Strategy[] {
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
