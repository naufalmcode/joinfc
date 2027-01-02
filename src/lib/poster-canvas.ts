// Draws the match poster to share, entirely in the browser.
import type { Scorer } from "@/lib/match-result";

const W = 1080;
const H = 1350;

export interface Poster {
  /** "SPARING MATCH" or "INTERNAL MATCH" */
  title: string;
  subtitle: string;
  sides: [string, string];
  score: [string, string];
  scorers: Scorer[];
  background: HTMLImageElement | null;
  logo: HTMLImageElement | null;
  /** Only for a sparring match. */
  opponentLogo: HTMLImageElement | null;
  sparring: boolean;
  /** Colour of the writing, and of the hashtag. */
  color: string;
  accent: string;
}

export function drawPoster(p: Poster): string {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const font = (size: number, weight = 700) => { ctx.font = `${weight} ${size}px ${family}`; };
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // The photo fills the poster, cut off rather than stretched
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, W, H);
  if (p.background) {
    const scale = Math.max(W / p.background.width, H / p.background.height);
    const w = p.background.width * scale;
    const h = p.background.height * scale;
    ctx.drawImage(p.background, (W - w) / 2, (H - h) / 2, w, h);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  [[0, 0.75], [0.3, 0.25], [0.55, 0.55], [1, 0.95]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(2,6,23,${alpha})`));
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // Shrinks the text until it fits
  const text = (value: string, x: number, y: number, size: number, width: number, color = p.color, weight = 700) => {
    let s = size;
    font(s, weight);
    while (s > 18 && ctx.measureText(value).width > width) font(--s, weight);
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
  };
  // A picture inside a square, keeping its shape
  const inside = (image: HTMLImageElement, x: number, y: number, size: number) => {
    const scale = size / Math.max(image.width, image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
  };
  const badge = (image: HTMLImageElement | null, name: string, x: number, y: number) => {
    if (image) return inside(image, x, y, 220);
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(x, y, 100, 0, 2 * Math.PI);
    ctx.fill();
    text(name.slice(0, 1).toUpperCase(), x, y, 100, 150, "#ffffff");
  };

  // A sparring poster already has the logo beside the score
  if (p.logo && !p.sparring) inside(p.logo, W / 2, 110, 150);
  text(p.title, W / 2, 250, 96, W - 100);
  text(p.subtitle, W / 2, 330, 34, W - 100, p.color, 400);

  // An internal match is between our own teams, so no second club logo
  const badgeY = 660;
  if (p.sparring) {
    badge(p.logo, p.sides[0], 210, badgeY);
    badge(p.opponentLogo, p.sides[1], W - 210, badgeY);
  }
  const hasScore = p.score[0] !== "" || p.score[1] !== "";
  text(hasScore ? `${p.score[0] || "-"}  :  ${p.score[1] || "-"}` : "VS", W / 2, badgeY, 150, 420);
  text(p.sides[0], p.sparring ? 210 : 270, badgeY + 160, 46, 360);
  text(p.sides[1], p.sparring ? W - 210 : W - 270, badgeY + 160, 46, 360);

  const lines = p.scorers.slice(0, 8);
  lines.forEach((s, i) => text(`⚽ ${s.name}${s.goals !== null ? ` (${s.goals})` : ""}`, W / 2, 920 + i * 44, 34, W - 160, p.color, 400));

  text("#JoinTheGame", W / 2, H - 70, 60, W - 100, p.accent);
  return canvas.toDataURL("image/png");
}
