// The club's own tactics, played in the chosen formation: by the player who
// watches, or by an example player when the whole team is shown.
// Pure functions only, no "@/" imports, so the tests can load this file.
import type { Point, Step } from "./position-guide.ts";
import { strategyTips, type Tip } from "./strategy-guide.ts";
import { apart, clamp, opponents, separate, squad } from "./team-shape.ts";

type Lang = "id" | "en";
type Line = readonly [string, string];
type Row = "keeper" | "back" | "mid" | "front";

/** What the team video says; X is the position of the example player. */
const TEAM: Record<string, Line[]> = {
  look: [["Yang pegang bola angkat kepala, lihat teman dulu.", "Whoever has the ball looks up for teammates first."], ["Dua teman dijaga lawan. Satu lagi kosong!", "Two teammates are marked. One is free!"], ["Oper ke teman yang kosong.", "Pass to the teammate who is free."]],
  space: [["Teman pegang bola dan ditekan. X tertutup lawan.", "A teammate is under pressure. X is blocked."], ["X jangan diam. Lari ke ruang kosong, bantu teman.", "X does not stand still: run into space and help."], ["Sekarang X gampang dioper.", "Now it is easy to pass to X."]],
  return: [["Ini posisi awal X.", "This is the position of X."], ["X mau maju dan keluar posisi? Boleh.", "X wants to leave the position? Fine."], ["Bola hilang! Tempat X kosong.", "The ball is lost! The place of X is empty."], ["X harus mau capek: lari balik ke posisi semula.", "X has to work: run back to where they were."]],
  passing: [["Utamakan umpan pendek ke teman yang dekat.", "Choose short passes to a teammate nearby first."], ["Pendek lebih gampang sampai.", "A short pass is more likely to arrive."], ["Umpan jauh terus? Gampang direbut lawan.", "Long balls all the time? Easily taken by them."], ["Ada teman jauh yang kosong dan X pede? Gas aja!", "Somebody far away is free and X feels confident? Go for it!"]],
  shoot: [["Depan terbuka? X boleh coba tembak dari jauh.", "Open ahead? X may try a shot from far."], ["Tembak! Kalau tidak gol, tidak apa-apa.", "Shoot! No goal is no problem."]],
  offside: [["X lewat dari bek terakhir saat bola dioper: offside.", "X is beyond the last defender when the ball is passed: offside."], ["Tunggu sejajar dengan bek terakhir lawan.", "Wait level with their last defender."], ["Bola sudah dioper, baru lari!", "Run only once the ball has been passed!"], ["Wasitnya cuma 1, keputusan bisa salah. Maklumi dan lanjut main.", "There is only 1 referee, who can be wrong. Accept it and play on."]],
  duel: [["Bola 50:50, X dan lawan sama-sama bisa ambil.", "A 50:50 ball: X and an opponent can both reach it."], ["Jangan terlalu dipaksa sampai tabrakan.", "Do not force it until you crash."], ["Mundur sedikit dan jaga ruang. Ingat, Senin kerja!", "Step back and guard the space. Remember, work on Monday!"]],
};

/** What it means for somebody in this row of the team. */
const DUTY: Record<string, Record<Row, Line>> = {
  look: {
    keeper: ["Cari bek yang kosong dulu, jangan buru-buru tendang.", "Look for a free defender first, do not rush the kick."],
    back: ["Cari teman di tengah yang kosong. Ragu? Oper ke kiper.", "Find a free midfielder. In doubt? Pass to the keeper."],
    mid: ["Lihat sekeliling sebelum bola datang.", "Look around you before the ball arrives."],
    front: ["Ada teman yang lebih bebas? Oper saja.", "Is a teammate more free? Just pass."],
  },
  space: {
    keeper: ["Siap jadi pilihan umpan ke belakang.", "Be ready as the pass back."],
    back: ["Geser sedikit supaya terlihat, tapi tetap di belakang bola.", "Step aside to be seen, but stay behind the ball."],
    mid: ["Dekati teman yang ditekan, buka badan ke depan.", "Come close to the teammate under pressure, facing forward."],
    front: ["Lepas dari bek lawan, minta bola ke kaki atau ke ruang.", "Get away from their defender and ask for the ball."],
  },
  return: {
    keeper: ["Ingatkan teman yang maju untuk balik, dan jaga gawang.", "Remind those who went up to come back, and guard the goal."],
    back: ["Boleh bantu serang, tapi kamu yang paling cepat harus balik.", "You may attack, but you must be the quickest to get back."],
    mid: ["Habis maju, balik lagi supaya tengah tidak kosong.", "After going up, come back so that the middle is not empty."],
    front: ["Bola hilang? Kembali ke garismu dan tutup umpan mereka.", "Ball lost? Return to your line and block their passes."],
  },
  passing: {
    keeper: ["Oper pendek ke bek. Tendang jauh kalau ditekan.", "Pass short to a defender. Kick long under pressure."],
    back: ["Umpan pendek dulu. Jangan oper melintang di depan gawang.", "Short passes first. Never across your own goal."],
    mid: ["Kamu penghubung. Oper pendek, lalu bergerak lagi.", "You are the link. Pass short, then move again."],
    front: ["Pantulkan pendek ke teman yang datang.", "Lay it off short to a teammate who arrives."],
  },
  shoot: {
    keeper: ["Maju sedikit, siap kalau lawan membalas cepat.", "Step up a little, ready for a quick break."],
    back: ["Jaga belakang, siap kalau bolanya memantul keluar.", "Guard the back, ready when the ball bounces out."],
    mid: ["Ini kesempatanmu kalau lawan tidak menutup.", "This is your chance when nobody closes you down."],
    front: ["Lihat gawang? Tembak saja, jangan ragu.", "See the goal? Shoot, do not hesitate."],
  },
  offside: {
    keeper: ["Lihat garis bek kita, suruh naik bareng.", "Watch our defensive line and call it up together."],
    back: ["Naik bareng bek lain supaya lawan yang kena offside.", "Move up with the other defenders to catch them offside."],
    mid: ["Oper sebelum temanmu lewat dari bek terakhir.", "Pass before your teammate is beyond the last defender."],
    front: ["Lirik bek terakhir, lari setelah bola dioper.", "Glance at the last defender and run after the pass."],
  },
  duel: {
    keeper: ["Panggil bolanya dengan keras kalau kamu yang ambil.", "Call loudly when you take the ball."],
    back: ["Tahan lawan, jangan asal terjang di depan gawang.", "Delay them, do not dive in close to goal."],
    mid: ["Tunggu bola pantulnya, biasanya jatuh di dekatmu.", "Wait for the loose ball, it often falls near you."],
    front: ["Kalah duluan? Lepas saja, lalu tekan lagi.", "They got there first? Let it go, then press again."],
  },
};

const fit = ([x, y]: Point): Point => [clamp(x, 0.07, 0.93), clamp(y, 0.05, 0.9)];

interface Scene {
  /** Who moves somewhere else than their own place. */
  at?: Record<number, Point>;
  /** Who has the ball, or where an opponent has it. */
  ball: number | Point;
  /** Opponents on a place of their own, by number. */
  foes?: Record<number, Point>;
  /** A way that has to be free of opponents. */
  way?: [Point, Point];
  top?: number;
  rest?: Partial<Step>;
  /** Where a loose ball lies. */
  loose?: Point;
}

/** The movements of one tactic, done by `actor`. */
function scenes(key: string, home: Point[], actor: number): { top: number; list: (place: Point[]) => Scene[] } {
  const { keeper } = squad(home);
  const others = (place: Point[]) => place.map((_, i) => i).filter((i) => i !== actor && i !== keeper).sort((a, b) => apart(place[a], place[actor]) - apart(place[b], place[actor]));
  const top = key === "offside" ? 0.64 : key === "return" || key === "duel" ? 0.62 : 0.74;
  return { top, list: (place) => {
    const me = place[actor];
    const near = others(place);
    const inward = me[0] > 0.5 ? -1 : 1;
    if (key === "look") {
      const [a, b, free] = near;
      const marks = { 0: [place[a][0], place[a][1] + 0.08] as Point, 1: [place[b][0], place[b][1] + 0.08] as Point };
      const way: [Point, Point] = [me, place[free]];
      return [
        { ball: actor, foes: marks, way, rest: { look: [place[a], place[b], place[free]] } },
        { ball: actor, foes: marks, way, rest: { look: [place[free]] } },
        { ball: free, foes: marks, way },
      ];
    }
    if (key === "space") {
      const mate = near.find((i) => apart(place[i], me) > 0.28) ?? near[near.length - 1];
      const ball = place[mate];
      const block: Point = [(ball[0] + me[0]) / 2, (ball[1] + me[1]) / 2];
      // Beside the opponent in between, on the side with the most room
      const turn = (angle: number): Point => {
        const a = Math.atan2((me[1] - ball[1]) * 1.4, me[0] - ball[0]) + angle;
        return fit([ball[0] + Math.cos(a) * 0.24, ball[1] + (Math.sin(a) * 0.24) / 1.4]);
      };
      const room = (p: Point) => Math.min(...place.filter((_, i) => i !== actor).map((q) => apart(p, q)), apart(p, ball) - 0.05);
      const spot = [0.9, -0.9, 1.5, -1.5].map(turn).sort((a, b) => room(b) - room(a))[0];
      const way: [Point, Point] = [ball, spot];
      return [
        { ball: mate, foes: { 1: block } },
        { ball: mate, foes: { 1: block }, at: { [actor]: spot }, way, rest: { runners: [actor] } },
        { ball: actor, foes: { 1: block }, at: { [actor]: spot }, way },
      ];
    }
    if (key === "return") {
      const away = fit([me[0] + inward * 0.06, 0.84]);
      const lost = fit([me[0] + inward * 0.05, me[1] + 0.14]);
      return [
        { ball: near[0] },
        { ball: near[0], at: { [actor]: away }, rest: { runners: [actor] } },
        { ball: lost, at: { [actor]: away }, rest: { zone: "danger" } },
        { ball: lost, rest: { zone: "safe", runners: [actor] } },
      ];
    }
    if (key === "passing") {
      const ahead = near.slice(1).filter((i) => place[i][1] >= me[1] - 0.05);
      const far = ahead.length ? ahead[ahead.length - 1] : near[near.length - 1];
      const cut: Point = [(me[0] + place[far][0]) / 2, (me[1] + place[far][1]) / 2];
      return [
        { ball: actor, way: [me, place[near[0]]] },
        { ball: near[0], way: [me, place[near[0]]] },
        { ball: cut, rest: { zone: "danger" } },
        { ball: far, way: [me, place[far]], rest: { zone: "safe" } },
      ];
    }
    if (key === "shoot") {
      const spot: Point = [clamp(0.5 + (me[0] - 0.5) * 0.5, 0.34, 0.66), 0.64];
      const goal: Point = [0.5, 0.94];
      // Teammates leave the way to goal open
      const aside = Object.fromEntries(near.filter((i) => place[i][1] > 0.6 && Math.abs(place[i][0] - 0.5) < 0.24)
        .map((i, n) => [i, [(place[i][0] === 0.5 ? n % 2 === 0 : place[i][0] < 0.5) ? 0.2 : 0.8, place[i][1]] as Point]));
      return [
        { ball: actor, at: { ...aside, [actor]: spot }, way: [spot, goal], rest: { look: [goal] } },
        { ball: actor, at: { ...aside, [actor]: spot }, way: [spot, goal], rest: { goal: "ours" } },
      ];
    }
    if (key === "offside") {
      const line = 0.76;
      const x = clamp(me[0], 0.2, 0.8);
      const passer = near.find((i) => place[i][1] < 0.6) ?? near[0];
      const backs = [0.12, 0.3, 0.5, 0.7, 0.88].filter((b) => Math.abs(b - x) > 0.11).sort((a, b) => Math.abs(a - 0.5) - Math.abs(b - 0.5)).slice(0, 3);
      const foes = Object.fromEntries(backs.map((b, i) => [3 + i, [b, line] as Point]));
      const scene = (y: number, rest: Partial<Step>): Scene => ({ ball: passer, at: { [actor]: [x, y] }, foes, rest: { offside: line, ...rest } });
      return [
        scene(0.87, { zone: "danger", sign: "OFFSIDE!" }),
        scene(0.745, { zone: "safe" }),
        { ...scene(0.75, { runners: [actor] }), ball: actor, loose: [x + 0.04, 0.82] },
        { ...scene(0.87, { runners: [actor] }), ball: actor },
      ];
    }
    const by = (x: number, y: number): Point => [me[0] + inward * x, me[1] + y];
    return [
      { ball: actor, foes: { 0: by(0.2, 0.18) }, loose: by(0.1, 0.09) },
      { ball: actor, at: { [actor]: by(0.05, 0.04) }, foes: { 0: by(0.13, 0.12) }, loose: by(0.16, 0.04), rest: { zone: "danger", sign: "💥" } },
      { ball: by(0.13, 0.12), at: { [actor]: by(0.03, -0.05) }, rest: { zone: "safe" } },
    ];
  } };
}

export function ownChapters(home: Point[], labels: string[], gameType: string | null, lang: Lang, me?: number): Tip[] {
  const n = lang === "id" ? 0 : 1;
  const { who, keeper, back, front, bottom, top } = squad(home);
  const row = (i: number): Row => (i === keeper ? "keeper" : back.includes(i) ? "back" : front.includes(i) ? "front" : "mid");
  const example: Record<string, number> = { look: who.mid, space: who.mid2, return: who.fullback, passing: who.mid, shoot: who.mid, offside: who.front, duel: who.mid };
  /** Whether a tactic is something for this player to do. */
  const does = (key: string, i: number) => key === "look" || key === "passing" || (key === "offside" ? row(i) === "front" : key === "shoot" ? row(i) === "mid" || row(i) === "front" : row(i) !== "keeper");

  return strategyTips(gameType, lang).map((tip) => {
    const { key } = tip;
    const actor = me !== undefined && does(key, me) ? me : example[key];
    const { top: highest, list } = scenes(key, home, actor);
    const place = home.map(([x, y], i): Point => (i === keeper ? [0.5, 0.06] : [x, 0.28 + (top > bottom ? (y - bottom) / (top - bottom) : 0) * (highest - 0.28)]));
    const steps = list(place).map((scene): Step => {
      const theirs = typeof scene.ball !== "number";
      const mates = place.map((p, i): Point => scene.at?.[i] ?? p);
      const ball = typeof scene.ball === "number" ? mates[scene.ball] : scene.ball;
      const foes = opponents(ball, theirs, Math.max(0.78, Math.min(0.86, highest + 0.06))).map((p, i): Point => scene.foes?.[i] ?? p);
      const fixed = new Set([keeper, actor, ...(typeof scene.ball === "number" ? [scene.ball] : [mates.length])]);
      if (key === "offside") [3, 4, 5].forEach((i) => fixed.add(mates.length + i));
      if (key === "duel") fixed.add(mates.length);
      const placed = separate(mates, foes, fixed, scene.way ?? null);
      const [x, y] = typeof scene.ball === "number" ? placed.mates[scene.ball] : placed.foes[0];
      return {
        team: true, zone: "normal", me: placed.mates[actor], ...placed, holder: typeof scene.ball === "number" ? scene.ball : "foe", runner: actor,
        ball: scene.loose ?? (scene.rest?.goal ? [0.5, 0.99] : [x + 0.045, y + (theirs ? -0.02 : 0.02)]), ...scene.rest, ...(me === undefined ? {} : { mine: me }),
      };
    });
    const texts = TEAM[key].map((line) => line[n].replace(/\bX\b/g, labels[actor]));
    return {
      key, title: tip.title, steps,
      // "Kamu" only when it really is the player who watches; the first tip tells left from right, which differs per formation
      texts: me === actor ? tip.texts.map((text, i) => (key === "look" && i === 1 ? texts[i] : text)) : texts,
      ...(me === undefined ? {} : { duties: steps.map(() => DUTY[key][row(me)][n]) }),
    };
  });
}
