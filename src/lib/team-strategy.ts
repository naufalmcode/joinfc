// Styles of play for a whole team, animated from the places of its formation.
// Pure functions only, no "@/" imports, so the tests can load this file.
import { roleOf } from "./formations.ts";
import { layoutTeam } from "./pitch-layout.ts";
import type { Point, Step } from "./position-guide.ts";
import { strategyTips, type Tip } from "./strategy-guide.ts";
import { ownChapters } from "./own-strategy.ts";
import { apart, clamp, opponents, separate, squad, type Who } from "./team-shape.ts";
import type { MatchPosition } from "./team-split.ts";

/** The club's own tactics first, then the styles known from Football Manager. */
export const STRATEGIES = ["joinfc", "control", "gegenpress", "tiki", "vertical", "wing", "route", "fluid", "direct", "catenaccio", "park"] as const;
export type Strategy = (typeof STRATEGIES)[number];
type Lang = "id" | "en";
/** Indonesian, English. */
type Line = readonly [string, string];

/** A known strategy, or null for the club's own. */
export const cleanStrategy = (value: unknown): Strategy | null => STRATEGIES.find((s) => s === value && s !== "joinfc") ?? null;

interface Shape { line: number; top: number; width: number }
interface Move {
  shape: Shape;
  /** Who has the ball, or where an opponent has it. */
  ball: Who | Point;
  /** Runs, or steps, to a place. */
  runs?: [Who, Point][];
  /** How many close in on the opponent with the ball. */
  press?: number;
  /** Height of their defence. */
  deep?: number;
  goal?: boolean;
  zone?: Step["zone"];
  sign?: string;
  /** Only where offside exists. */
  football?: boolean;
  text: Line;
}
interface Style { name: string; about: Line; hold: Move[]; attack: Move[]; lost: Move[]; defend: Move[] }

const wide: Shape = { line: 0.38, top: 0.8, width: 1.1 };
const normal: Shape = { line: 0.3, top: 0.76, width: 1 };
const tight: Shape = { line: 0.42, top: 0.8, width: 0.72 };
const high: Shape = { line: 0.46, top: 0.84, width: 0.85 };
const middle: Shape = { line: 0.27, top: 0.64, width: 0.85 };
const low: Shape = { line: 0.2, top: 0.54, width: 0.78 };
const bus: Shape = { line: 0.15, top: 0.4, width: 0.66 };
const box: [Who, Point] = ["front", [0.5, 0.88]];

/** The club's own rules, played by the whole team. What one player does is in own-strategy.ts. */
const OWN: Omit<Style, "name" | "about"> = {
  hold: [
    { shape: wide, ball: "back", text: ["Yang pegang bola lihat dulu, cari teman yang kosong.", "Whoever has the ball looks first for a teammate who is free."] },
    { shape: wide, ball: "mid", runs: [["mid2", [0.34, 0.56]], ["wing", [0.84, 0.66]]], text: ["Yang tidak pegang bola cari ruang kosong dan bantu teman.", "Those without the ball find free space and help."] },
    { shape: wide, ball: "mid2", text: ["Utamakan umpan pendek. Lebih gampang sampai.", "Short passes first. They arrive more easily."] },
  ],
  attack: [
    { shape: normal, ball: "mid", text: ["Maju bareng dengan umpan pendek. Jangan selalu umpan jauh.", "Go forward together with short passes, not always long ones."] },
    { shape: wide, ball: "wing", runs: [["wing", [0.86, 0.72]]], text: ["Ada teman jauh yang kosong dan pede? Umpan jauh, gas aja!", "Somebody far away is free and you feel confident? Play it long!"] },
    { shape: { ...wide, top: 0.72 }, ball: "wing", deep: 0.78, football: true, text: ["Awas offside! Yang depan tunggu sejajar bek lawan. Wasit cuma 1, bisa salah.", "Mind offside: forwards wait level with their defence. The 1 referee can be wrong."] },
    { shape: wide, ball: "mid", runs: [["mid", [0.5, 0.62]]], text: ["Bola balik ke tengah. Depan terbuka? Boleh coba dari jauh.", "Back to the middle. Open ahead? Try one from far."] },
    { shape: wide, ball: "mid", runs: [["mid", [0.5, 0.64]]], goal: true, text: ["Tembak! Tidak gol juga tidak apa-apa.", "Shoot! No goal is no problem."] },
  ],
  lost: [
    { shape: wide, ball: [0.62, 0.6], runs: [["fullback", [0.86, 0.74]]], zone: "danger", text: ["Bola hilang saat ada yang maju. Tempatnya jadi kosong!", "The ball is lost while somebody is forward. Their place is empty!"] },
    { shape: normal, ball: [0.62, 0.56], press: 1, text: ["Yang terdekat menahan bola, yang lain mulai turun.", "The nearest one delays the ball, the others start to drop."] },
    { shape: middle, ball: [0.6, 0.5], press: 1, zone: "safe", text: ["Semua mau capek: balik lagi ke posisi semula.", "Everyone works hard: back to where they were."] },
  ],
  defend: [
    { shape: middle, ball: [0.4, 0.56], press: 1, text: ["Satu orang dekati bola, yang lain rapat jaga ruang.", "One goes to the ball, the others stay close and guard the space."] },
    { shape: middle, ball: [0.44, 0.5], press: 1, text: ["Bola 50:50 jangan terlalu dipaksa. Ingat, Senin kerja!", "Do not force a 50:50 ball. Remember, work on Monday!"] },
    { shape: normal, ball: "mid", zone: "safe", text: ["Dapat bola? Tenang, oper pendek lagi ke teman yang kosong.", "Won it? Stay calm and pass short to a free teammate."] },
  ],
};

const STYLES: Record<Exclude<Strategy, "joinfc">, Style> = {
  control: {
    name: "Control Possession",
    about: ["Kuasai bola dengan sabar, serang saat celahnya ada.", "Keep the ball patiently and attack when a gap opens."],
    hold: [
      { shape: wide, ball: "back", text: ["Bek saling oper. Tidak perlu maju kalau belum ada celah.", "Defenders pass to each other. No need to go forward without a gap."] },
      { shape: wide, ball: "fullback", text: ["Geser bola ke samping supaya lawan ikut bergeser.", "Move the ball wide so that they have to shift."] },
      { shape: wide, ball: "mid", text: ["Kembali ke tengah. Lawan lari terus, kita hemat tenaga.", "Back to the middle. They keep running, we save energy."] },
    ],
    attack: [
      { shape: wide, ball: "back", text: ["Mulai dari bek. Semua melebar supaya lapangan jadi luas.", "Start from the back. Everyone spreads out to make the pitch big."] },
      { shape: wide, ball: "mid", text: ["Oper pendek ke tengah. Tidak usah buru-buru.", "Short pass into midfield. No need to hurry."] },
      { shape: wide, ball: "wing", text: ["Tertutup? Pindahkan bola ke sisi lain sampai ada celah.", "Closed down? Move the ball to the side until a gap opens."] },
      { shape: wide, ball: "front", runs: [box], goal: true, text: ["Celah terbuka, umpan ke depan dan selesaikan!", "There is the gap: pass forward and finish!"] },
    ],
    lost: [
      { shape: wide, ball: [0.6, 0.6], zone: "danger", text: ["Bola hilang saat tim sedang melebar.", "The ball is lost while the team is spread out."] },
      { shape: high, ball: [0.6, 0.58], press: 2, zone: "safe", text: ["Dua terdekat menekan, yang lain merapat.", "The nearest two press, the others close up."] },
    ],
    defend: [
      { shape: high, ball: [0.4, 0.66], press: 1, text: ["Garis bek naik, jadi jarak antar pemain rapat.", "The back line moves up, so the team stays close together."] },
      { shape: high, ball: "mid", zone: "safe", text: ["Bola direbut? Tahan dulu, mulai lagi dengan sabar.", "Won it back? Keep it and patiently start again."] },
    ],
  },
  gegenpress: {
    name: "Gegenpress",
    about: ["Begitu bola hilang, langsung rebut lagi ramai-ramai. Butuh stamina.", "Win the ball back together the moment it is lost. Needs stamina."],
    hold: [
      { shape: high, ball: "back", text: ["Bek ikut naik supaya jarak antar pemain dekat.", "The defenders move up so that everyone is close."] },
      { shape: high, ball: "mid", text: ["Tahan bola sebentar saja, lalu cari jalan ke depan.", "Keep the ball only briefly, then look forward."] },
    ],
    attack: [
      { shape: high, ball: "mid", text: ["Main cepat dan maju bersama-sama.", "Play fast and move up together."] },
      { shape: high, ball: "wing", runs: [["front", [0.5, 0.82]]], text: ["Langsung oper ke depan, jangan lama pegang bola.", "Pass forward at once, do not hold the ball."] },
      { shape: high, ball: "front", runs: [box], goal: true, text: ["Serang saat lawan belum siap. Tembak!", "Attack before they are ready. Shoot!"] },
    ],
    lost: [
      { shape: high, ball: [0.5, 0.68], zone: "danger", text: ["Bola hilang! Jangan mundur dulu.", "The ball is lost! Do not run back yet."] },
      { shape: high, ball: [0.5, 0.68], press: 4, zone: "safe", sign: "PRESS!", text: ["Yang terdekat langsung kepung, sekitar 5 detik.", "The nearest players surround them at once, for about 5 seconds."] },
      { shape: high, ball: "mid", zone: "safe", text: ["Bola didapat dekat gawang lawan. Serang lagi!", "The ball is won close to their goal. Attack again!"] },
    ],
    defend: [
      { shape: { ...high, line: 0.5, top: 0.88 }, ball: [0.35, 0.78], press: 3, text: ["Tekan sejak lawan mulai dari belakang.", "Press as soon as they start from the back."] },
      { shape: middle, ball: [0.4, 0.56], press: 1, zone: "danger", text: ["Kalau tekanan lewat, semua cepat lari balik.", "If they get through the press, everyone runs back quickly."] },
    ],
  },
  tiki: {
    name: "Tiki-Taka",
    about: ["Banyak umpan pendek, selalu buat segitiga.", "Many short passes, always forming triangles."],
    hold: [
      { shape: tight, ball: "mid", text: ["Oper pendek, satu dua sentuhan.", "Short passes, one or two touches."] },
      { shape: tight, ball: "mid2", text: ["Habis oper, pindah tempat supaya segitiganya tetap ada.", "After a pass, move so that the triangle stays."] },
      { shape: tight, ball: "back", text: ["Jalan tertutup? Balik ke bek, mulai lagi.", "Blocked? Go back to a defender and start again."] },
    ],
    attack: [
      { shape: tight, ball: "back", text: ["Mulai pendek dari belakang. Berdiri berdekatan.", "Start short from the back. Stay close together."] },
      { shape: tight, ball: "mid", text: ["Buat segitiga: yang pegang bola selalu punya 2 pilihan.", "Make triangles: whoever has the ball always has 2 options."] },
      { shape: tight, ball: "mid2", text: ["Oper, lalu bergerak lagi. Satu dua sentuhan saja.", "Pass, then move again. One or two touches only."] },
      { shape: tight, ball: "wing", text: ["Lawan capek mengejar, celah mulai terbuka.", "They tire from chasing and gaps appear."] },
      { shape: tight, ball: "front", runs: [box], goal: true, text: ["Umpan pendek terakhir, lalu selesaikan!", "One last short pass, then finish!"] },
    ],
    lost: [
      { shape: tight, ball: [0.5, 0.64], zone: "danger", text: ["Umpan terpotong.", "A pass is cut out."] },
      { shape: tight, ball: [0.5, 0.64], press: 3, zone: "safe", text: ["Karena berdekatan, tiga orang bisa langsung menekan.", "Being close together, three players can press at once."] },
    ],
    defend: [
      { shape: high, ball: [0.4, 0.7], press: 2, text: ["Rebut bola setinggi mungkin, jauh dari gawang sendiri.", "Win the ball as high as possible, far from your own goal."] },
      { shape: high, ball: "mid", zone: "safe", text: ["Dapat bola, langsung main umpan pendek lagi.", "Once you have it, go back to short passes."] },
    ],
  },
  vertical: {
    name: "Vertical Tiki-Taka",
    about: ["Umpan pendek juga, tapi selalu maju lewat tengah.", "Short passes too, but always forward through the middle."],
    hold: [
      { shape: tight, ball: "back", text: ["Bek menunggu teman di tengah kosong.", "The defender waits until a midfielder is free."] },
      { shape: tight, ball: "mid2", text: ["Oper ke tengah, langsung lihat ke depan.", "Pass into midfield and look forward at once."] },
    ],
    attack: [
      { shape: tight, ball: "back", text: ["Semua merapat ke tengah.", "Everyone moves towards the middle."] },
      { shape: tight, ball: "mid", text: ["Umpan pendek, tapi arahnya ke depan.", "Short passes, but going forward."] },
      { shape: tight, ball: "front", text: ["Depan menerima dan menahan bola sebentar.", "The forward receives and holds the ball for a moment."] },
      { shape: tight, ball: "mid2", runs: [["mid2", [0.62, 0.72]], ["front", [0.44, 0.83]]], text: ["Satu-dua! Yang dari tengah lari maju menerima.", "One-two! The midfielder runs forward to receive it."] },
      { shape: tight, ball: "front", runs: [["front", [0.5, 0.89]]], goal: true, text: ["Tembus dari tengah dan selesaikan!", "Through the middle, and finish!"] },
    ],
    lost: [
      { shape: tight, ball: [0.5, 0.6], zone: "danger", text: ["Bola hilang di tengah yang ramai.", "The ball is lost in the crowded middle."] },
      { shape: tight, ball: [0.5, 0.6], press: 3, zone: "safe", text: ["Langsung tekan, tutup jalan lewat tengah.", "Press at once and close the middle."] },
    ],
    defend: [
      { shape: { ...middle, width: 0.7 }, ball: [0.5, 0.58], press: 1, text: ["Tengah dijaga rapat.", "The middle is kept tight."] },
      { shape: { ...middle, width: 0.8 }, ball: [0.84, 0.5], press: 2, text: ["Sisi kita memang kosong, jadi geser bareng kalau bola ke samping.", "Our sides are open, so shift over together when the ball goes wide."] },
    ],
  },
  wing: {
    name: "Wing Play",
    about: ["Serang lewat sisi lapangan, lalu umpan silang.", "Attack down the sides, then cross the ball."],
    hold: [
      { shape: wide, ball: "back", text: ["Semua melebar. Lihat sisi mana yang kosong.", "Everyone spreads out. See which side is free."] },
      { shape: wide, ball: "mid", text: ["Pancing lawan ke tengah dulu.", "Draw them into the middle first."] },
      { shape: wide, ball: "fullback", text: ["Sekarang sisi luar kosong. Oper ke samping!", "Now the outside is free. Pass it wide!"] },
    ],
    attack: [
      { shape: wide, ball: "fullback", text: ["Bola ke samping. Pemain sisi berdiri selebar mungkin.", "Ball to the side. Wide players stand as wide as they can."] },
      { shape: wide, ball: "wing", runs: [["wing", [0.9, 0.72]]], text: ["Sayap membawa bola maju di pinggir.", "The winger takes the ball forward along the line."] },
      { shape: wide, ball: "wing", runs: [["wing", [0.88, 0.84]], ["fullback", [0.93, 0.64]], ["front", [0.54, 0.86]], ["farWing", [0.26, 0.82]]], text: ["Teman di belakangnya ikut naik. Yang lain masuk kotak.", "A teammate follows from behind. Others run into the box."] },
      { shape: wide, ball: "front", runs: [["front", [0.5, 0.89]], ["farWing", [0.3, 0.86]]], goal: true, text: ["Umpan silang ke tengah. Sambut!", "Cross into the middle. Finish it!"] },
    ],
    lost: [
      { shape: wide, ball: [0.72, 0.76], zone: "danger", text: ["Umpan silang dipotong, sisi kita kosong.", "The cross is cleared and our side is open."] },
      { shape: middle, ball: [0.7, 0.6], press: 1, zone: "safe", text: ["Yang dekat menahan, yang naik lari balik ke sisinya.", "The nearest delays, those who went up run back to their side."] },
    ],
    defend: [
      { shape: { ...middle, width: 1 }, ball: [0.84, 0.54], press: 2, text: ["Jaga sisi berdua: sayap membantu bek.", "Guard the side in pairs: the winger helps the full-back."] },
      { shape: { ...normal, width: 1.05 }, ball: "fullback", zone: "safe", text: ["Dapat bola? Langsung keluarkan ke samping.", "Won it? Send it straight out wide."] },
    ],
  },
  route: {
    name: "Route One",
    about: ["Bola jauh langsung ke depan, lalu rebut bola pantulnya.", "Long balls straight to the front, then win the second ball."],
    hold: [
      { shape: normal, ball: "back", text: ["Tidak lama-lama pegang bola di belakang.", "Do not keep the ball at the back for long."] },
      { shape: normal, ball: "keeper", text: ["Ditekan? Balikkan ke kiper, siapkan tendangan jauh.", "Under pressure? Back to the keeper, ready for a long kick."] },
    ],
    attack: [
      { shape: normal, ball: "keeper", text: ["Kiper atau bek pegang bola. Tidak perlu lewat tengah.", "The keeper or a defender has it. No need to go through midfield."] },
      { shape: normal, ball: "front", runs: [["front", [0.5, 0.72]]], text: ["Tendang jauh ke pemain depan yang kuat duel.", "Kick it long to a forward who is strong in duels."] },
      { shape: { ...normal, line: 0.4 }, ball: "mid", runs: [["mid", [0.46, 0.62]], ["front", [0.56, 0.8]]], text: ["Yang lain maju berebut bola pantul.", "The others move up to win the second ball."] },
      { shape: { ...normal, line: 0.4 }, ball: "front", runs: [box], goal: true, text: ["Dapat bolanya? Langsung tembak!", "Got the ball? Shoot right away!"] },
    ],
    lost: [
      { shape: normal, ball: [0.5, 0.64], zone: "danger", text: ["Kalah duel, bola ke lawan.", "The duel is lost and they have the ball."] },
      { shape: middle, ball: [0.5, 0.6], press: 1, zone: "safe", text: ["Tidak masalah, bek kita masih di tempatnya.", "No problem, our defenders are still in place."] },
    ],
    defend: [
      { shape: middle, ball: [0.45, 0.52], press: 1, text: ["Jaga bentuk, jangan keluar dari posisi.", "Keep the shape, do not leave your position."] },
      { shape: middle, ball: "back", zone: "safe", text: ["Bola didapat, langsung siapkan tendangan jauh lagi.", "Once it is won, get ready for another long ball."] },
    ],
  },
  fluid: {
    name: "Fluid Counter-Attack",
    about: ["Tunggu di belakang, lalu balas cepat dengan umpan pendek.", "Wait at the back, then break quickly with short passes."],
    hold: [
      { shape: low, ball: "back", text: ["Baru dapat bola? Tenangkan dulu sebentar.", "Just won the ball? Calm it down for a moment."] },
      { shape: low, ball: "mid", text: ["Lawan masih maju? Siap-siap lari. Kalau tidak, tahan bolanya.", "Are they still pushed up? Get ready to run. If not, keep the ball."] },
    ],
    attack: [
      { shape: low, ball: "mid", deep: 0.6, text: ["Bola direbut saat lawan sedang maju.", "The ball is won while they are pushed up."] },
      { shape: { ...low, line: 0.26, top: 0.58 }, ball: "wing", deep: 0.62, text: ["Umpan pendek dan cepat ke sisi.", "A short, quick pass to the side."] },
      { shape: normal, ball: "wing", deep: 0.68, runs: [["wing", [0.8, 0.7]], ["front", [0.5, 0.78]], ["farWing", [0.24, 0.74]]], text: ["Tiga atau empat orang lari bareng ke ruang kosong.", "Three or four run together into the space."] },
      { shape: normal, ball: "front", deep: 0.76, runs: [box], goal: true, text: ["Selesaikan sebelum lawan sempat balik!", "Finish before they can get back!"] },
    ],
    lost: [
      { shape: normal, ball: [0.55, 0.66], zone: "danger", text: ["Serangan balik gagal.", "The counter-attack fails."] },
      { shape: low, ball: [0.52, 0.56], zone: "safe", text: ["Jangan dikejar terus. Mundur dan rapikan barisan.", "Do not keep chasing. Drop back and get in line."] },
    ],
    defend: [
      { shape: low, ball: [0.4, 0.58], text: ["Bertahan agak dalam, biarkan lawan maju.", "Defend fairly deep and let them come."] },
      { shape: low, ball: [0.6, 0.46], press: 2, text: ["Begitu masuk daerah kita, rebut!", "As soon as they enter our area, win it!"] },
    ],
  },
  direct: {
    name: "Direct Counter-Attack",
    about: ["Rebut bola, langsung kirim jauh ke ruang kosong di depan.", "Win the ball and send it long into the space ahead."],
    hold: [
      { shape: low, ball: "keeper", text: ["Kiper pegang bola, lihat dulu ke depan.", "The keeper has the ball and looks ahead first."] },
      { shape: low, ball: "back", text: ["Depan belum siap? Tahan sebentar di bek.", "Forwards not ready? Keep it at the back for a moment."] },
    ],
    attack: [
      { shape: low, ball: "back", deep: 0.58, text: ["Bola direbut di belakang. Lawan sedang naik semua.", "The ball is won at the back. They are all pushed up."] },
      { shape: low, ball: "front", deep: 0.6, runs: [["front", [0.56, 0.74]]], text: ["Langsung umpan jauh ke belakang bek lawan.", "Go long at once, behind their defenders."] },
      { shape: normal, ball: "front", deep: 0.72, runs: [box, ["wing", [0.78, 0.76]]], goal: true, text: ["Depan adu lari dan tembak!", "The forward wins the race and shoots!"] },
    ],
    lost: [
      { shape: middle, ball: [0.5, 0.66], zone: "danger", text: ["Umpan jauhnya terpotong.", "The long ball is cut out."] },
      { shape: low, ball: [0.5, 0.58], zone: "safe", text: ["Yang lain memang masih di belakang, jadi tetap aman.", "The others stayed back, so we are still safe."] },
    ],
    defend: [
      { shape: low, ball: [0.45, 0.56], text: ["Biarkan lawan naik supaya belakang mereka kosong.", "Let them come up so that the space behind them opens."] },
      { shape: low, ball: [0.55, 0.44], press: 2, text: ["Rapat di tengah, lalu rebut.", "Stay tight in the middle, then win it."] },
    ],
  },
  catenaccio: {
    name: "Catenaccio",
    about: ["Bertahan sangat rapi, satu gol pun cukup.", "Defend in strict order; one goal is enough."],
    hold: [
      { shape: low, ball: "back", text: ["Oper aman di belakang, biar waktu berjalan.", "Safe passes at the back while the clock runs."] },
      { shape: low, ball: "fullback", text: ["Ke samping kalau tengah ramai.", "Go wide when the middle is crowded."] },
      { shape: low, ball: "keeper", text: ["Ragu? Kembali ke kiper.", "In doubt? Back to the keeper."] },
    ],
    attack: [
      { shape: low, ball: "back", text: ["Main pelan dan jangan ambil risiko.", "Play slowly and take no risks."] },
      { shape: low, ball: "front", runs: [["front", [0.5, 0.62]]], text: ["Bola panjang ke depan, cukup 2 atau 3 orang yang maju.", "Long ball forward; only 2 or 3 go with it."] },
      { shape: low, ball: "front", runs: [box, ["wing", [0.74, 0.78]]], goal: true, text: ["Kesempatannya sedikit, jadi manfaatkan. Bola mati juga!", "Chances are few, so use them. Set pieces too!"] },
    ],
    lost: [
      { shape: low, ball: [0.5, 0.64], zone: "danger", text: ["Bola hilang di depan.", "The ball is lost up front."] },
      { shape: low, ball: [0.5, 0.56], zone: "safe", text: ["Barisan belakang tidak pernah ikut naik, jadi tetap lengkap.", "The back line never went up, so it is still complete."] },
    ],
    defend: [
      { shape: low, ball: [0.4, 0.5], press: 1, text: ["Satu menekan, yang di belakangnya siap menutup.", "One presses, the one behind is ready to cover."] },
      { shape: { ...low, line: 0.17, top: 0.48 }, ball: [0.62, 0.38], press: 2, zone: "safe", text: ["Lawan lolos satu, masih ada satu lagi yang menjaga.", "If they beat one, there is always another one behind."] },
    ],
  },
  park: {
    name: "Park the Bus",
    about: ["Semua di belakang. Cocok saat sedang unggul.", "Everybody behind the ball. Good for protecting a lead."],
    hold: [
      { shape: bus, ball: "keeper", text: ["Kiper tidak buru-buru, semua rapikan posisi.", "The keeper takes time while everyone gets in place."] },
      { shape: low, ball: "fullback", text: ["Bawa bola ke pinggir, jauh dari gawang kita.", "Take the ball to the side, away from our goal."] },
    ],
    attack: [
      { shape: bus, ball: "back", deep: 0.6, text: ["Dapat bola? Buang jauh, jangan main di depan gawang.", "Won it? Clear it long, do not play in front of goal."] },
      { shape: bus, ball: "front", deep: 0.62, runs: [["front", [0.56, 0.7]]], text: ["Satu orang di depan mengejar bolanya.", "One player up front chases the ball."] },
      { shape: low, ball: "front", deep: 0.72, runs: [box], goal: true, text: ["Kalau ada kesempatan, tembak. Kalau tidak, tahan bolanya.", "If there is a chance, shoot. If not, hold the ball."] },
    ],
    lost: [
      { shape: low, ball: [0.5, 0.6], zone: "danger", text: ["Bola hilang.", "The ball is lost."] },
      { shape: bus, ball: [0.5, 0.52], zone: "safe", text: ["Tidak usah ditekan. Semua langsung mundur.", "Do not press. Everyone drops back at once."] },
    ],
    defend: [
      { shape: bus, ball: [0.4, 0.5], text: ["Dua baris rapat di depan gawang. Tengah ditutup.", "Two tight rows in front of goal. The middle is closed."] },
      { shape: bus, ball: [0.84, 0.36], press: 1, zone: "safe", text: ["Biarkan lawan main di pinggir, jaga umpan silangnya.", "Let them play out wide and watch for the cross."] },
    ],
  },
};

const PHASES: { key: "hold" | "attack" | "lost" | "defend"; title: Line }[] = [
  { key: "hold", title: ["Menguasai bola", "Keeping the ball"] },
  { key: "attack", title: ["Saat menyerang", "Attacking"] },
  { key: "lost", title: ["Bola hilang", "Ball lost"] },
  { key: "defend", title: ["Saat bertahan", "Defending"] },
];

function animate(home: Point[], moves: Move[]): Step[] {
  const { who, keeper, bottom, top } = squad(home);
  const steps: Step[] = [];
  for (const move of moves) {
    const { shape, ball, runs = [], press = 0, goal } = move;
    const theirs = typeof ball !== "string";
    const mates = home.map(([x, y], i): Point =>
      i === keeper ? [0.5, shape.line > 0.35 ? 0.1 : 0.06]
        : [clamp(0.5 + (x - 0.5) * shape.width, 0.07, 0.93), shape.line + (top > bottom ? (y - bottom) / (top - bottom) : 0) * (shape.top - shape.line)]);
    // Without the ball the team shifts towards it
    if (theirs) mates.forEach((p, i) => { if (i !== keeper) p[0] = clamp(p[0] + (ball[0] - 0.5) * 0.25, 0.07, 0.93); });
    const runners = new Set<number>();
    for (const [name, place] of runs) {
      if (runners.has(who[name])) continue;
      mates[who[name]] = place;
      runners.add(who[name]);
    }
    if (theirs && press > 0) {
      const near = mates.map((_, i) => i).filter((i) => i !== keeper).sort((a, b) => apart(mates[a], ball) - apart(mates[b], ball)).slice(0, press);
      // From the side of our goal first, then all around
      const angles = [-90, -20, -160, 60].slice(0, near.length);
      for (const angle of angles) {
        const spot: Point = [ball[0] + Math.cos((angle * Math.PI) / 180) * 0.125, ball[1] + (Math.sin((angle * Math.PI) / 180) * 0.125) / 1.4];
        const free = near.filter((i) => !runners.has(i)).sort((a, b) => apart(mates[a], spot) - apart(mates[b], spot))[0];
        mates[free] = [clamp(spot[0], 0.06, 0.94), spot[1]];
        runners.add(free);
      }
    }
    const holder = theirs ? ("foe" as const) : who[ball];
    const at = theirs ? ball : mates[who[ball]];
    const before = steps[steps.length - 1];
    // Their defence stands behind our forwards, except when a pass was just played past it
    const furthest = Math.max(...mates.filter((_, i) => !runners.has(i)).map((p) => p[1]));
    const deep = Math.min(0.88, Math.max(move.deep ?? 0.78, furthest + 0.02));
    const pass: [Point, Point] | null = !theirs && before && typeof before.holder === "number" && before.holder !== holder ? [before.mates[before.holder], at] : null;
    const fixed = new Set(theirs ? [keeper, mates.length] : [keeper, who[ball]]);
    const placed = separate(mates, opponents(at, theirs, deep), fixed, pass);
    const [x, y] = theirs ? placed.foes[0] : placed.mates[who[ball]];
    steps.push({
      team: true, zone: move.zone ?? "normal", me: [0.5, 0.5], ...placed, holder, runners: [...runners],
      ball: goal ? [0.5, 0.99] : [x + 0.045, y + (theirs ? -0.02 : 0.02)],
      ...(goal ? { goal: "ours" as const } : {}), ...(move.sign ? { sign: move.sign } : {}),
    });
  }
  return steps;
}

/** What one player does in a step, from where they stand and who has the ball. */
function duty(phase: (typeof PHASES)[number]["key"], steps: Step[], i: number, me: number, home: Point[], labels: string[], n: 0 | 1): string {
  const { keeper, back, front } = squad(home);
  const step = steps[i];
  const line = me === keeper ? "keeper" : back.includes(me) ? "back" : front.includes(me) ? "front" : "mid";
  const x = home[me][0];
  const wide = Math.abs(x - 0.5) > 0.2;
  const side = ([["kiri", "left"], ["kanan", "right"]] as const)[x < 0.5 ? 0 : 1][n];
  const say = (...text: Line) => text[n];

  if (step.holder === me) {
    if (step.goal) return say("Kamu yang menyelesaikan. Tembak!", "You finish it. Shoot!");
    const next = steps[i + 1]?.holder;
    if (typeof next === "number" && next !== me) return say(`Bola di kamu. Cari ${labels[next]}, lalu oper.`, `You have the ball. Find the ${labels[next]} and pass.`);
    if (next === me) return say("Bola di kamu. Bawa maju.", "You have the ball. Take it forward.");
    return say("Bola di kamu. Tenang, cari teman yang kosong.", "You have the ball. Stay calm and find a free teammate.");
  }
  if (step.holder === "foe") {
    if (step.runners?.includes(me)) return say("Kamu ikut menekan. Dekati yang pegang bola.", "You join the press. Close down the ball.");
    if (line === "keeper") return say("Atur bek di depanmu dan siap di gawang.", "Direct your defenders and be ready in goal.");
    if (phase === "lost" && i === 0) return say("Jangan berhenti. Lihat bola, siap bereaksi.", "Do not stop. Watch the ball, be ready to react.");
    if (line === "back") return wide ? say(`Jaga sisi ${side}, sejajar dengan bek lain.`, `Guard the ${side} side, level with the other defenders.`)
      : say("Jaga depan gawang, sejajar dengan bek lain.", "Guard the front of goal, level with the other defenders.");
    if (line === "front") return say("Tutup jalan umpan mereka, siap serang balik.", "Block their passes, ready to counter-attack.");
    return wide ? say(`Bantu bek di sisi ${side}.`, `Help the defender on the ${side} side.`) : say("Tutup tengah, di depan para bek.", "Close the middle, in front of the defenders.");
  }
  if (phase === "lost" || phase === "defend") return say("Bola sudah kita dapat. Cari tempat kosong.", "We have the ball again. Find free space.");
  if (step.runners?.includes(me)) return step.mates[me][1] > 0.8 ? say("Lari masuk ke depan gawang!", "Run in front of their goal!") : say("Lari ke ruang kosong di depanmu.", "Run into the space ahead of you.");
  if (steps[i + 1]?.holder === me) return say("Siap-siap, bola berikutnya ke kamu.", "Get ready, the next ball comes to you.");
  if (steps[i - 1]?.holder === me) return say("Habis mengoper, bergerak lagi cari tempat kosong.", "After your pass, move again into free space.");
  if (line === "keeper") return say("Siap menerima kalau teman mengoper ke belakang.", "Be ready if a teammate passes back.");
  if (line === "back") return wide ? say(`Dukung dari sisi ${side}, jangan lupa jalan pulang.`, `Support from the ${side}, and mind the way back.`)
    : say("Tetap di belakang bola, jaga dari serangan balik.", "Stay behind the ball, guard against a counter-attack.");
  if (line === "front") return say("Bikin bek lawan sibuk, siap di depan gawang.", "Keep their defenders busy, ready in front of goal.");
  return wide ? say(`Jaga sisi ${side} supaya ada pilihan umpan.`, `Hold the ${side} side so that there is a pass.`) : say("Dekati bola supaya mudah dioper.", "Come close to the ball so that it is easy to pass to you.");
}

export function strategyName(strategy: Strategy | null, lang: Lang): string {
  if (!strategy || strategy === "joinfc") return lang === "id" ? "Strategi Join FC" : "Join FC tactics";
  return STYLES[strategy].name;
}

export function strategyAbout(strategy: Strategy | null, lang: Lang): string {
  const n = lang === "id" ? 0 : 1;
  if (!strategy || strategy === "joinfc") return ["Strategi simpel kita. Berlaku untuk semua posisi dan formasi.", "Our own simple tactics, for every position and formation."][n];
  return STYLES[strategy].about[n];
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
  const own = !strategy || strategy === "joinfc";
  if (own && me !== undefined) return { labels, chapters: ownChapters(home, labels, gameType, lang, me) };
  const style = own ? OWN : STYLES[strategy];
  return {
    labels,
    chapters: PHASES.map(({ key, title }) => {
      const moves = style[key].filter((m) => !m.football || gameType === "football");
      const steps = animate(home, moves);
      return {
        key, title: title[n], texts: moves.map((m) => m.text[n]),
        steps: me === undefined ? steps : steps.map((s) => ({ ...s, mine: me })),
        ...(me === undefined ? {} : { duties: steps.map((_, i) => duty(key, steps, i, me, home, labels, n)) }),
      };
    }),
  };
}

/** Strategies that fit the players of a formation. */
export function suitedStrategies(positions: MatchPosition[]): Strategy[] {
  const count = (...roles: string[]) => positions.filter((p) => roles.includes(roleOf(p) ?? "")).reduce((sum, p) => sum + p.perTeam, 0);
  const inner = count("cdm", "cm", "cam");
  const wingers = count("rw", "lw") > 0;
  const sides = wingers || count("rm", "lm") > 0;
  const fullbacks = count("rb", "lb", "rwb", "lwb") > 0;
  const strikers = count("st", "cf");
  const centreBacks = count("cb");
  const fits: Record<Exclude<Strategy, "joinfc">, boolean> = {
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
