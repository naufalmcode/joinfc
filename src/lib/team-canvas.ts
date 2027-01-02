// Draws the team pictures in the browser. Only images from this site, so the
// canvas can always be saved.
import type { Spot } from "@/lib/pitch-layout";
import { CLUB_YELLOW } from "@/lib/poster-style";
import { textOn } from "@/lib/team-info";

const WIDTH = 1080;
const PAD = 60;
const LOGO = 150;

/** Null when it cannot be loaded; the pictures are still useful without it. */
export function loadLogo(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = "/logo-joinfc.png";
  });
}

/** Top right corner; returns the width left for the title. */
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null): number {
  if (!logo) return WIDTH - 2 * PAD;
  ctx.drawImage(logo, WIDTH - PAD - LOGO, 40, LOGO, LOGO);
  return WIDTH - 2 * PAD - LOGO - 30;
}

function newCanvas(height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const font = (size: number, weight = 400) => { ctx.font = `${weight} ${size}px ${family}`; };
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.textBaseline = "middle";
  return { canvas, ctx, font };
}

/** Shortens the text with … until it fits. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text;
  const chars = [...text];
  while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > width) chars.pop();
  return chars.join("").trimEnd() + "…";
}

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines.map((l) => fit(ctx, l, width));
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = Math.max(2, r / 9);
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
}

/** The captain's yellow C. */
function captainBadge(ctx: CanvasRenderingContext2D, font: (size: number, weight?: number) => void, x: number, y: number) {
  ctx.beginPath();
  ctx.arc(x, y, 17, 0, Math.PI * 2);
  ctx.fillStyle = "#facc15";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#111827";
  ctx.stroke();
  ctx.fillStyle = "#111827";
  ctx.textAlign = "center";
  font(24, 700);
  ctx.fillText("C", x, y + 1);
}

type Point = [number, number];

// The pitch as seen from behind the own goal: u runs from left (0) to right (1),
// v from the own goal (0) to the other goal (1).
const PITCH_WIDTH = 1010;
const PITCH_HEIGHT = 1190;
/** How much smaller the far end looks. */
const DEPTH = 0.42;
const scaleAt = (v: number) => 1 / (1 + DEPTH * v);

function projector(bottom: number) {
  return (u: number, v: number): Point => [
    WIDTH / 2 + (u - 0.5) * PITCH_WIDTH * scaleAt(v),
    bottom - (PITCH_HEIGHT * (1 - scaleAt(v))) / (1 - scaleAt(1)),
  ];
}

function path(ctx: CanvasRenderingContext2D, points: Point[], close = false) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  if (close) ctx.closePath();
}

/** Grass, lines and goals; the front edge of the pitch lies at `bottom`. */
function drawPitch(ctx: CanvasRenderingContext2D, bottom: number) {
  const at = projector(bottom);
  const edge = 0.025;
  const [nearLeft, nearRight] = [at(-edge, -edge), at(1 + edge, -edge)];
  const [farLeft, farRight] = [at(-edge, 1 + edge), at(1 + edge, 1 + edge)];

  // The pitch is a slab: shadow below it, then its front side
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 50;
  ctx.shadowOffsetY = 24;
  path(ctx, [farLeft, farRight, nearRight, [nearRight[0], nearRight[1] + 26], [nearLeft[0], nearLeft[1] + 26], nearLeft], true);
  ctx.fillStyle = "#14532d";
  ctx.fill();
  ctx.restore();
  const side = ctx.createLinearGradient(0, nearLeft[1], 0, nearLeft[1] + 26);
  side.addColorStop(0, "#5b3a1e");
  side.addColorStop(1, "#2b1a0d");
  ctx.fillStyle = side;
  ctx.fillRect(nearLeft[0], nearLeft[1], nearRight[0] - nearLeft[0], 26);

  path(ctx, [farLeft, farRight, nearRight, nearLeft], true);
  ctx.fillStyle = "#15803d";
  ctx.fill();
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    path(ctx, [at(0, i / stripes), at(1, i / stripes), at(1, (i + 1) / stripes), at(0, (i + 1) / stripes)], true);
    ctx.fillStyle = i % 2 ? "#1a8f45" : "#157a3a";
    ctx.fill();
  }
  // Floodlight in the middle, darker towards the far end
  path(ctx, [farLeft, farRight, nearRight, nearLeft], true);
  const light = ctx.createRadialGradient(WIDTH / 2, bottom - PITCH_HEIGHT * 0.5, 60, WIDTH / 2, bottom - PITCH_HEIGHT * 0.5, 780);
  light.addColorStop(0, "rgba(255,255,255,0.14)");
  light.addColorStop(0.5, "rgba(255,255,255,0)");
  light.addColorStop(1, "rgba(0,0,0,0.4)");
  ctx.fillStyle = light;
  ctx.fill();

  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineJoin = "round";
  const line = (points: Point[], close = false) => {
    path(ctx, points.map(([u, v]) => at(u, v)), close);
    ctx.lineWidth = 5 * scaleAt(points[0][1]);
    ctx.stroke();
  };
  // Circles are drawn in pitch units: v covers more ground than u
  const ratio = 0.68;
  const arc = (v: number, radius: number, from: number, to: number) =>
    line(Array.from({ length: 49 }, (_, i): Point => {
      const angle = from + ((to - from) * i) / 48;
      return [0.5 + radius * Math.cos(angle), v + radius * ratio * Math.sin(angle)];
    }));
  line([[0, 0], [1, 0], [1, 1], [0, 1]], true);
  line([[0, 0.5], [1, 0.5]]);
  arc(0.5, 0.13, 0, Math.PI * 2);
  for (const [goal, inward] of [[0, 1], [1, -1]]) {
    line([[0.22, goal], [0.22, goal + inward * 0.15], [0.78, goal + inward * 0.15], [0.78, goal]]);
    line([[0.36, goal], [0.36, goal + inward * 0.055], [0.64, goal + inward * 0.055], [0.64, goal]]);
    arc(goal + inward * 0.15, 0.09, 0, inward * Math.PI);
  }

  const goalAt = (v: number, back: number) => {
    const height = 74 * scaleAt(v);
    const [left, right] = [at(0.4, v), at(0.6, v)];
    const [backLeft, backRight] = [at(0.41, back), at(0.59, back)];
    const up = ([x, y]: Point, h: number): Point => [x, y - h];
    const mix = (a: Point, b: Point, f: number): Point => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 12; i++) {
      path(ctx, [up(mix(left, right, i / 12), height), up(mix(backLeft, backRight, i / 12), height * 0.7), mix(backLeft, backRight, i / 12)]);
      ctx.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      const h = (height * 0.7 * i) / 4;
      path(ctx, [mix(left, up(left, height), i / 4), up(backLeft, h), up(backRight, h), mix(right, up(right, height), i / 4)]);
      ctx.stroke();
    }
    path(ctx, [left, up(left, height), up(right, height), right]);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 7 * scaleAt(v);
    ctx.stroke();
  };
  goalAt(1, 1.035);
  goalAt(0, -0.02);
}

/** A player as a shirt standing on the pitch; returns the height of its middle. */
function drawJersey(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.beginPath();
  ctx.ellipse(x + r * 0.35, y, r * 1.15, r * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.fill();
  const centre = y - r * 1.35;
  // Right half of the outline from the collar down; the left half mirrors it
  const half: Point[] = [[0.38, -1], [0.78, -0.88], [1.4, -0.34], [1.04, 0.1], [0.74, -0.14], [0.74, 1.35]];
  const outline = () => {
    path(ctx, [...half, ...[...half].reverse().map(([u, v]): Point => [-u, v])].map(([u, v]): Point => [x + u * r, centre + v * r]));
    ctx.quadraticCurveTo(x, centre - r * 0.58, x + half[0][0] * r, centre + half[0][1] * r);
    ctx.closePath();
  };
  outline();
  ctx.fillStyle = color;
  ctx.fill();
  // Light from the upper left
  const shine = ctx.createLinearGradient(x - r, centre - r, x + r, centre + r * 1.35);
  shine.addColorStop(0, "rgba(255,255,255,0.28)");
  shine.addColorStop(0.5, "rgba(255,255,255,0)");
  shine.addColorStop(1, "rgba(0,0,0,0.35)");
  ctx.fillStyle = shine;
  ctx.fill();
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(2, r / 11);
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
  return centre;
}

/** The club's hashtag, centred at height `y`. */
function hashtag(ctx: CanvasRenderingContext2D, font: (size: number, weight?: number) => void, y: number) {
  ctx.textAlign = "center";
  ctx.fillStyle = CLUB_YELLOW;
  font(40, 700);
  ctx.fillText("#JoinTheGame", WIDTH / 2, y);
  ctx.textAlign = "left";
}

/** One team in its formation. */
export function drawFormation({ title, subtitle, team, color, spots, emptyLabel, logo }: {
  logo: HTMLImageElement | null;
  title: string;
  subtitle: string;
  team: string;
  color: string;
  spots: Spot[];
  emptyLabel: string;
}): string {
  const top = 230;
  const pitchHeight = 1330;
  const { canvas, ctx, font } = newCanvas(top + pitchHeight + 100);

  const room = drawLogo(ctx, logo);
  dot(ctx, PAD + 38, 88, 36, color);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "left";
  // Long team names get smaller before they are cut off
  for (let size = 64; size >= 44; size -= 4) {
    font(size, 700);
    if (ctx.measureText(team).width <= room - 100) break;
  }
  ctx.fillText(fit(ctx, team, room - 100), PAD + 100, 88);
  font(32);
  ctx.fillStyle = "#d1d5db";
  ctx.fillText(fit(ctx, title, room), PAD, 156);
  font(28);
  ctx.fillStyle = "#9ca3af";
  ctx.fillText(fit(ctx, subtitle, room), PAD, 196);

  const bottom = top + pitchHeight - 60;
  drawPitch(ctx, bottom);

  const at = projector(bottom);
  // The far players first, so that nearer ones stand in front of them
  for (const spot of [...spots].sort((a, b) => b.y - a.y)) {
    const [x, y] = at(spot.x, spot.y);
    const depth = scaleAt(spot.y);
    // Text shrinks less than the players, to stay readable
    const size = Math.max(0.85, depth);
    const nearest = Math.min(1, ...spots.filter((s) => s !== spot && Math.abs(s.y - spot.y) < 0.08).map((s) => Math.abs(s.x - spot.x)));
    const space = Math.min(300, PITCH_WIDTH * depth * nearest - 12, 2 * (Math.min(x, WIDTH - x) - 8));
    ctx.globalAlpha = spot.name ? 1 : 0.5;
    const r = 48 * depth;
    const centre = drawJersey(ctx, x, y, r, spot.name ? color : "#374151");
    ctx.textAlign = "center";
    if (spot.name && spot.number) {
      ctx.fillStyle = textOn(color);
      font(38 * depth, 700);
      ctx.fillText(String(spot.number), x, centre + 2);
    }
    if (spot.captain) captainBadge(ctx, font, x + r * 0.85, centre - r * 0.75);
    ctx.textAlign = "center";
    font(30 * size, 700);
    const name = fit(ctx, spot.name || emptyLabel, space - 20);
    const nameWidth = ctx.measureText(name).width;
    font(23 * size);
    const label = fit(ctx, spot.label, space - 20);
    const boxWidth = Math.max(nameWidth, ctx.measureText(label).width) + 20;
    ctx.beginPath();
    ctx.roundRect(x - boxWidth / 2, y + 10, boxWidth, 64 * size, 8);
    ctx.fillStyle = "rgba(3,7,18,0.72)";
    ctx.fill();
    ctx.fillStyle = "#d1fae5";
    ctx.fillText(label, x, y + 10 + 48 * size);
    ctx.fillStyle = "#ffffff";
    font(30 * size, 700);
    ctx.fillText(name, x, y + 10 + 20 * size);
    ctx.globalAlpha = 1;
  }

  hashtag(ctx, font, canvas.height - 50);
  return canvas.toDataURL("image/png");
}

/** Everybody with their team. */
export function drawList({ title, subtitle, teams, waiting, logo }: {
  logo: HTMLImageElement | null;
  title: string;
  subtitle: string;
  teams: { name: string; color: string; rows: { number: number; name: string; label: string; captain: boolean }[] }[];
  /** Label and names, or null when nobody is waiting. */
  waiting: string | null;
}): string {
  const gap = 30;
  const cardWidth = teams.length === 1 ? WIDTH - 2 * PAD : (WIDTH - 2 * PAD - gap) / 2;
  const row = 48;
  const cardHeight = (count: number) => 100 + count * row + 20;
  const pairs = Array.from({ length: Math.ceil(teams.length / 2) }, (_, i) => teams.slice(i * 2, i * 2 + 2));
  const heights = pairs.map((pair) => cardHeight(Math.max(...pair.map((t) => t.rows.length))));
  const measure = newCanvas(1);
  measure.font(30);
  const waitingLines = waiting ? wrap(measure.ctx, waiting, WIDTH - 2 * PAD) : [];
  const top = 220;
  const { canvas, ctx, font } = newCanvas(top + heights.reduce((a, h) => a + h + gap, 0) + (waitingLines.length ? waitingLines.length * 44 + 20 : 0) + 90);

  const room = drawLogo(ctx, logo);
  ctx.fillStyle = "#ffffff";
  // A long match name gets smaller before it is cut off
  for (let size = 54; size >= 36; size -= 2) {
    font(size, 700);
    if (ctx.measureText(title).width <= room) break;
  }
  ctx.fillText(fit(ctx, title, room), PAD, 88);
  font(30);
  ctx.fillStyle = "#9ca3af";
  ctx.fillText(fit(ctx, subtitle, room), PAD, 146);

  let y = top;
  pairs.forEach((pair, p) => {
    pair.forEach((team, i) => {
      const x = PAD + i * (cardWidth + gap);
      ctx.fillStyle = "#1f2937";
      ctx.fillRect(x, y, cardWidth, heights[p]);
      dot(ctx, x + 48, y + 52, 22, team.color);
      ctx.fillStyle = "#ffffff";
      font(38, 700);
      ctx.fillText(fit(ctx, team.name, cardWidth - 110), x + 86, y + 54);
      team.rows.forEach((r, n) => {
        const rowY = y + 122 + n * row;
        font(24);
        ctx.textAlign = "right";
        ctx.fillStyle = "#9ca3af";
        const label = fit(ctx, r.label, cardWidth * 0.48);
        ctx.fillText(label, x + cardWidth - 24, rowY);
        const labelWidth = ctx.measureText(label).width;
        ctx.textAlign = "left";
        ctx.fillStyle = "#f3f4f6";
        font(30);
        const name = fit(ctx, `${r.number}. ${r.name}`, cardWidth - labelWidth - 64 - (r.captain ? 44 : 0));
        ctx.fillText(name, x + 24, rowY);
        if (r.captain) {
          captainBadge(ctx, font, x + 24 + ctx.measureText(name).width + 26, rowY - 1);
          ctx.textAlign = "left";
        }
      });
    });
    y += heights[p] + gap;
  });
  font(30);
  ctx.fillStyle = "#fde047";
  waitingLines.forEach((line, i) => ctx.fillText(line, PAD, y + 20 + i * 44));
  hashtag(ctx, font, canvas.height - 45);
  return canvas.toDataURL("image/png");
}
