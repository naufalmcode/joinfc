// What a strategy asks of a position, on top of what the position always does.
// Pure data and functions, no "@/" imports, so the tests can load this file.
import type { Strategy } from "./team-strategy.ts";

/** Indonesian, English. */
type Line = readonly [string, string];
/** With the ball, and without it. */
type Focus = readonly [Line, Line];
export type FocusGroup = "keeper" | "centre" | "side" | "mid" | "wing" | "front";

const GROUP: Record<string, FocusGroup> = {
  kiper: "keeper", bek: "centre", bekTengah: "centre", bekSayap: "side", wingBack: "side",
  gelandangBertahan: "mid", tengah: "mid", gelandangTengah: "mid", gelandangSerang: "mid",
  sayap: "wing", gelandangSayap: "wing", striker: "front", penyerangTengah: "front",
};
const f = (a: string, b: string, c: string, d: string): Focus => [[a, b], [c, d]];

const FOCUS: Record<Exclude<Strategy, "joinfc">, Partial<Record<FocusGroup, Focus>>> = {
  control: {
    keeper: f("Oper pendek ke bek, jangan buang bola.", "Pass short to a defender, do not kick it away.", "Garis bek naik, jadi siap menyapu bola di belakang mereka.", "The back line is high, so be ready to sweep behind it."),
    centre: f("Saling oper dengan sabar sampai ada teman tengah kosong.", "Pass patiently until a midfielder is free.", "Naik dan rapat dengan pemain tengah.", "Move up and stay close to the midfield."),
    side: f("Buka di pinggir, jadi tempat memindahkan bola.", "Open up wide, so that the ball can be moved to you.", "Arahkan lawan ke pinggir, jangan kasih jalan ke tengah.", "Steer them wide, never let them inside."),
    mid: f("Selalu minta bola, lalu pindahkan ke sisi lain.", "Always ask for the ball, then move it to the other side.", "Tutup tengah, bola biar lewat pinggir.", "Close the middle and let the ball go wide."),
    wing: f("Tetap melebar. Tertutup? Kembalikan ke tengah.", "Stay wide. Closed down? Give it back to the middle.", "Bantu menjepit lawan di pinggir.", "Help to trap them at the side."),
    front: f("Sabar tunggu celah, lalu lari saat umpan terobosan.", "Wait for the gap, then run onto the through ball.", "Ganggu bek lawan supaya tidak tenang mengoper.", "Bother their defenders so they cannot pass in peace."),
  },
  gegenpress: {
    keeper: f("Mulai cepat lewat bek terdekat.", "Start quickly through the nearest defender.", "Berani maju, karena bek kita jauh di depan.", "Dare to come out, as our defenders are far up."),
    centre: f("Ikut naik supaya jarak antar pemain dekat.", "Move up too, so that the team stays close.", "Jaga penyerang lawan di garis yang tinggi.", "Mark their forward on a high line."),
    side: f("Naik mendukung serangan di sisimu.", "Go up and support the attack on your side.", "Bola hilang di sisimu? Langsung tekan.", "Ball lost on your side? Press at once."),
    mid: f("Jangan lama pegang bola, langsung cari yang di depan.", "Do not hold the ball, look forward at once.", "Bola hilang? Kejar saat itu juga, sekitar 5 detik.", "Ball lost? Hunt it right away, for about 5 seconds."),
    wing: f("Lari ke celah, lalu umpan silang datar secepatnya.", "Run into the gap, then a low cross as soon as you can.", "Jepit lawan di pinggir bersama teman.", "Trap them at the side with a teammate."),
    front: f("Siap menerima terobosan begitu bola direbut.", "Be ready for the through ball as soon as it is won.", "Kamu yang pertama menekan bek mereka.", "You are the first to press their defenders."),
  },
  tiki: {
    keeper: f("Ikut mengoper pendek seperti pemain biasa.", "Join in with short passes like any other player.", "Berdiri agak maju, dekat dengan bek.", "Stand a little forward, close to the defenders."),
    centre: f("Buat segitiga dengan teman terdekat.", "Make a triangle with the nearest teammates.", "Ikut naik, rebut bola jauh dari gawang kita.", "Move up and win the ball far from our goal."),
    side: f("Masuk membantu segitiga, lari ke ruang di sisi.", "Join the triangle and run into the space at the side.", "Tutup umpan pendek mereka di sisimu.", "Block their short passes on your side."),
    mid: f("Satu dua sentuhan, habis mengoper langsung pindah.", "One or two touches, and move right after your pass.", "Tekan bersama dua teman terdekat.", "Press together with the two nearest teammates."),
    wing: f("Masuk ke samping bek lawan, lalu umpan tarik.", "Get in beside their defender, then cut it back.", "Tutup jalan umpan ke tengah.", "Block the way for passes into the middle."),
    front: f("Jadi tembok: terima, langsung kembalikan, lalu lari.", "Be the wall: receive, give it back, then run.", "Tekan bek yang pegang bola.", "Press the defender on the ball."),
  },
  vertical: {
    keeper: f("Oper pendek ke bek tengah.", "Pass short to a centre-back.", "Siap menyapu bola terobosan lewat tengah.", "Be ready to sweep up through balls down the middle."),
    centre: f("Cari teman di tengah, operannya lurus ke depan.", "Find a midfielder and pass straight forward.", "Jaga tengah, jangan tertarik ke pinggir.", "Guard the middle, do not get drawn wide."),
    side: f("Rapat ke dalam, jangan terlalu melebar.", "Stay narrow, not too wide.", "Bola di sisimu? Geser bersama satu barisan.", "Ball on your side? Shift together with the whole line."),
    mid: f("Main satu-dua dengan penyerang, lalu maju lagi.", "Play one-twos with the forward, then go again.", "Tiga orang menutup tengah, kamu salah satunya.", "Three players close the middle, and you are one."),
    wing: f("Masuk ke tengah, buka sisi untuk bek.", "Move inside and leave the side to the defender.", "Turun dan rapat ke tengah.", "Drop back and close to the middle."),
    front: f("Tahan bola sebentar, kembalikan, lalu lari ke celah.", "Hold the ball, give it back, then run into the gap.", "Halangi umpan mereka ke tengah.", "Block their passes into the middle."),
  },
  wing: {
    keeper: f("Bagikan bola ke bek sisi.", "Give the ball to a full-back.", "Siap keluar mengambil umpan silang.", "Be ready to come out for crosses."),
    centre: f("Pindahkan bola ke sisi yang kosong.", "Move the ball to the open side.", "Jaga depan gawang saat bek sisi naik.", "Guard the goal while the full-back is up."),
    side: f("Menyusul lewat luar, lalu umpan silang lambung.", "Overlap on the outside, then a high cross.", "Habis naik, lari balik ke sisimu.", "After going up, run back to your side."),
    mid: f("Pancing lawan ke tengah, lalu lempar ke sisi.", "Draw them inside, then send it wide.", "Bantu jaga sisi saat bek naik.", "Help to guard the side while the full-back is up."),
    wing: f("Selebar mungkin, kirim umpan silang lewat atas bek.", "As wide as you can, cross it over the defenders.", "Turun, jaga sisi berdua dengan bek.", "Drop back and guard the side with the full-back."),
    front: f("Lari ke tiang dekat atau tiang jauh saat umpan silang.", "Run to the near or far post for the cross.", "Turun sedikit, siap menerima lagi.", "Drop a little, ready to receive again."),
  },
  route: {
    keeper: f("Tendang jauh ke penyerang, lewati semua orang.", "Kick it long to the forward, over everybody.", "Tetap di gawang, banyak bola jauh datang.", "Stay in goal, many long balls will come."),
    centre: f("Jangan lama pegang bola, kirim ke depan.", "Do not keep the ball, send it forward.", "Jangan keluar dari posisi, jaga bentuk.", "Do not leave your position, keep the shape."),
    side: f("Kirim bola ke depan, tidak perlu ikut naik jauh.", "Send it forward, no need to go far up.", "Tetap sejajar dengan bek lain.", "Stay level with the other defenders."),
    mid: f("Maju rebut bola pantul dari duel penyerang.", "Move up and win the second ball after the duel.", "Halau di tengah sebelum sampai ke bek.", "Stop them in the middle before they reach the defence."),
    wing: f("Lari di dekat penyerang, sambut bola pantul.", "Run near the forward for the second ball.", "Turun, jaga bentuk barisan.", "Drop back and keep the line in shape."),
    front: f("Menangkan duel, tahan bola sampai teman datang.", "Win the duel and hold the ball until help arrives.", "Tetap di depan, siap bola jauh berikutnya.", "Stay up front, ready for the next long ball."),
  },
  fluid: {
    keeper: f("Dapat bola? Cepat bagikan sebelum lawan balik.", "Got the ball? Hand it out before they are back.", "Bek bertahan dalam, jadi tetap dekat gawang.", "The defence is deep, so stay close to goal."),
    centre: f("Tenang, oper pendek ke teman yang siap lari.", "Stay calm, pass short to somebody ready to run.", "Tunggu lawan masuk, jangan maju duluan.", "Wait for them to come, do not step out first."),
    side: f("Setelah direbut, buka ke pinggir.", "Once it is won, open up wide.", "Rapat ke bek tengah.", "Stay close to the centre-backs."),
    mid: f("Oper lalu ikut lari, jangan cuma menonton.", "Pass and run along, do not just watch.", "Kamu yang merebut saat lawan masuk daerah kita.", "You win the ball once they enter our area."),
    wing: f("Lari secepatnya ke ruang kosong, lalu silang datar.", "Run into the space at full speed, then a low cross.", "Turun sampai dekat bek.", "Drop back close to the defenders."),
    front: f("Tahan bola atau lari ke celah, lihat teman dulu.", "Hold the ball or run into the gap, look first.", "Turun sedikit, siap jadi awal serangan balik.", "Drop a little, ready to start the counter."),
  },
  direct: {
    keeper: f("Lihat ke depan dulu, ada yang sudah lari?", "Look ahead first: is somebody already running?", "Tetap dekat gawang, bek bertahan dalam.", "Stay close to goal, the defence is deep."),
    centre: f("Rebut, lalu kirim terobosan lambung ke depan.", "Win it, then lift it over the top.", "Rapat di tengah, biarkan lawan naik.", "Stay tight in the middle, let them come up."),
    side: f("Jangan lama, langsung kirim ke ruang kosong.", "No delay, send it into the space.", "Rapat, jangan sampai dilewati di luar.", "Stay tight, do not get beaten on the outside."),
    mid: f("Bola pertama selalu ke depan.", "Your first ball always goes forward.", "Kepung berdua, rebut, langsung kirim.", "Close them down in pairs, win it, send it."),
    wing: f("Lari ke belakang bek lawan begitu bola direbut.", "Run behind their defence as soon as it is won.", "Turun menutup sisi.", "Drop back and close the side."),
    front: f("Adu lari ke bola lambung di belakang bek.", "Race for the lifted ball behind the defence.", "Berdiri dekat bek terakhir mereka, siap lari.", "Stand near their last defender, ready to run."),
  },
  catenaccio: {
    keeper: f("Pelan-pelan, biar waktu berjalan.", "Take your time and let the clock run.", "Atur bek: siapa menekan, siapa menutup.", "Direct the defence: who presses, who covers."),
    centre: f("Utamakan aman, baru kirim jauh.", "Safety first, then a long ball.", "Satu menekan, satu lagi menutup di belakangnya.", "One presses, another covers behind."),
    side: f("Tetap di belakang, jarang ikut naik.", "Stay back, and seldom go up.", "Jaga satu lawan terus, jangan lepas.", "Stick to one opponent, do not let go."),
    mid: f("Jangan ikut maju semua, cukup satu orang.", "Do not all go up, one is enough.", "Tutup ruang di depan bek.", "Close the space in front of the defence."),
    wing: f("Maju sesekali, lalu cepat kembali.", "Go forward now and then, and come back fast.", "Turun sampai sejajar pemain tengah.", "Drop level with the midfield."),
    front: f("Peluangnya sedikit, manfaatkan, bola mati juga.", "Chances are few, so use them, set pieces too.", "Halangi bek lawan yang mau naik.", "Hold up defenders who want to come forward."),
  },
  park: {
    keeper: f("Tidak usah buru-buru, tunggu semua rapi.", "No hurry, wait until everybody is in place.", "Atur dua barisan di depanmu supaya rapat.", "Keep the two lines in front of you tight."),
    centre: f("Buang jauh, jangan main di depan gawang.", "Clear it long, do not play in front of goal.", "Tetap di depan kotak, halau semua bola.", "Stay in front of the box and clear everything."),
    side: f("Bawa bola ke pinggir, jauh dari gawang.", "Take the ball wide, away from goal.", "Rapat ke dalam, biarkan mereka di pinggir.", "Stay narrow and let them have the side."),
    mid: f("Jangan ikut maju, jaga di depan bek.", "Do not go up, stay in front of the defence.", "Kamu barisan kedua, geser bareng ke arah bola.", "You are the second line, shift together to the ball."),
    wing: f("Kejar bola jauh kalau ada kesempatan.", "Chase the long ball if there is a chance.", "Jadi bek tambahan di sisimu.", "Be an extra defender on your side."),
    front: f("Kejar bola sendirian, tahan selama mungkin.", "Chase the ball alone and hold it as long as you can.", "Ikut turun ke belakang bola.", "Get behind the ball as well."),
  },
};

/** Null for the club's own tactics, whose rules the guide itself explains. `spot` is where the player stands. */
export function positionFocus(strategy: Strategy | null, role: string, spot: [number, number], lang: "id" | "en"): { ours: string; theirs: string } | null {
  if (!strategy || strategy === "joinfc") return null;
  const wide = Math.abs(spot[0] - 0.5) > 0.24;
  // Positions of the admin's own are known by where they stand
  const group = GROUP[role] ?? (wide && spot[1] > 0.35 ? "wing" : spot[1] < 0.42 ? "centre" : spot[1] > 0.66 ? "front" : "mid");
  const list = FOCUS[strategy];
  const focus = list[group] ?? list.centre;
  if (!focus) return null;
  const n = lang === "id" ? 0 : 1;
  return { ours: focus[0][n], theirs: focus[1][n] };
}
