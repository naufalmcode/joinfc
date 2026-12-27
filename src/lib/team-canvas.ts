// Draws the team pictures in the browser. Only images from this site, so the
// canvas can always be saved.
import type { Spot } from "@/lib/pitch-layout";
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

/** One team in its formation. */
export function drawFormation({ title, subtitle, team, color, spots, turns, emptyLabel, logo }: {
  logo: HTMLImageElement | null;
  title: string;
  subtitle: string;
  team: string;
  color: string;
  spots: Spot[];
  /** Futsal: who comes on next, e.g. "Giliran 1: Budi". */
  turns: string[];
  emptyLabel: string;
}): string {
  const top = 230;
  const pitchHeight = 1090;
  const measure = newCanvas(1);
  measure.font(32);
  const turnLines = turns.length > 0 ? wrap(measure.ctx, turns.join("  •  "), WIDTH - 2 * PAD) : [];
  const { canvas, ctx, font } = newCanvas(top + pitchHeight + 40 + (turnLines.length ? turnLines.length * 46 + 20 : 0));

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

  // Pitch, own goal at the bottom
  const left = 40;
  const width = WIDTH - 2 * left;
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 ? "#166534" : "#15803d";
    ctx.fillRect(left, top + (i * pitchHeight) / 10, width, pitchHeight / 10 + 1);
  }
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(left + 16, top + 16, width - 32, pitchHeight - 32);
  const middle = top + pitchHeight / 2;
  ctx.beginPath();
  ctx.moveTo(left + 16, middle);
  ctx.lineTo(left + width - 16, middle);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(WIDTH / 2, middle, 110, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(WIDTH / 2 - 230, top + 16, 460, 150);
  ctx.strokeRect(WIDTH / 2 - 230, top + pitchHeight - 166, 460, 150);

  ctx.textAlign = "center";
  for (const spot of spots) {
    const x = left + spot.x * width;
    const y = top + pitchHeight - 30 - spot.y * (pitchHeight - 60) - 20;
    const inLine = spots.filter((s) => s.y === spot.y).length;
    const space = Math.min(300, (width / Math.max(inLine, 1)) - 12, 2 * (Math.min(x - left, left + width - x) - 4));
    ctx.globalAlpha = spot.name ? 1 : 0.45;
    dot(ctx, x, y - 24, 38, spot.name ? color : "#374151");
    if (spot.name) {
      ctx.fillStyle = textOn(color);
      font(34, 700);
      ctx.fillText([...spot.name][0].toUpperCase(), x, y - 22);
    }
    if (spot.captain) captainBadge(ctx, font, x + 34, y - 52);
    font(30, 700);
    const name = fit(ctx, spot.name || emptyLabel, space - 20);
    const nameWidth = ctx.measureText(name).width;
    font(24);
    const label = fit(ctx, spot.label, space - 20);
    const boxWidth = Math.max(nameWidth, ctx.measureText(label).width) + 20;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - boxWidth / 2, y + 20, boxWidth, 66);
    ctx.fillStyle = "#d1fae5";
    ctx.fillText(label, x, y + 71);
    ctx.fillStyle = "#ffffff";
    font(30, 700);
    ctx.fillText(name, x, y + 40);
    ctx.globalAlpha = 1;
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  font(32);
  turnLines.forEach((line, i) => ctx.fillText(line, PAD, top + pitchHeight + 50 + i * 46));
  return canvas.toDataURL("image/png");
}

/** Everybody with their team. */
export function drawList({ title, subtitle, teams, waiting, logo }: {
  logo: HTMLImageElement | null;
  title: string;
  subtitle: string;
  teams: { name: string; color: string; rows: { name: string; label: string; captain: boolean }[] }[];
  /** Label and names, or null when nobody is waiting. */
  waiting: string | null;
}): string {
  const gap = 30;
  const cardWidth = (WIDTH - 2 * PAD - gap) / 2;
  const row = 48;
  const cardHeight = (count: number) => 100 + count * row + 20;
  const pairs = Array.from({ length: Math.ceil(teams.length / 2) }, (_, i) => teams.slice(i * 2, i * 2 + 2));
  const heights = pairs.map((pair) => cardHeight(Math.max(...pair.map((t) => t.rows.length))));
  const measure = newCanvas(1);
  measure.font(30);
  const waitingLines = waiting ? wrap(measure.ctx, waiting, WIDTH - 2 * PAD) : [];
  const top = 220;
  const { canvas, ctx, font } = newCanvas(top + heights.reduce((a, h) => a + h + gap, 0) + (waitingLines.length ? waitingLines.length * 44 + 20 : 0) + 30);

  const room = drawLogo(ctx, logo);
  ctx.fillStyle = "#ffffff";
  font(54, 700);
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
        const name = fit(ctx, `${n + 1}. ${r.name}`, cardWidth - labelWidth - 64 - (r.captain ? 44 : 0));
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
  return canvas.toDataURL("image/png");
}
