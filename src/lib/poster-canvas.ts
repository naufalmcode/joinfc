// Draws the match poster to share, entirely in the browser.
import type { Scorer } from "@/lib/match-result";
import { cropFor, photoCells, type Framing, type PosterLayout } from "@/lib/poster-layout";

export interface PosterPhoto extends Framing { image: HTMLImageElement }
export interface Sponsor { name: string; logo: HTMLImageElement | null }

export interface Poster {
  width: number;
  height: number;
  /** "SPARING MATCH" or "INTERNAL MATCH" */
  title: string;
  subtitle: string;
  sides: [string, string];
  score: [string, string];
  scorers: Scorer[];
  photos: PosterPhoto[];
  layout: PosterLayout;
  sponsors: Sponsor[];
  sponsorLabel: string;
  logo: HTMLImageElement | null;
  /** Only for a sparring match. */
  opponentLogo: HTMLImageElement | null;
  sparring: boolean;
  /** Colour of the writing, and of the hashtag. */
  color: string;
  accent: string;
}

export function drawPoster(p: Poster): string {
  const { width: W, height: H } = p;
  // Everything was drawn up for 1080 x 1350; shorter posters shrink it
  const u = Math.min(1, H / 1350);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const font = (size: number, weight = 700) => { ctx.font = `${weight} ${size}px ${family}`; };
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  // The photos fill the poster, cut off rather than stretched, with a thin line between them
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, W, H);
  photoCells(p.layout, p.photos.length, W, H).forEach((cell, i) => {
    const photo = p.photos[i];
    const { sx, sy, sw, sh } = cropFor(photo.image.width, photo.image.height, cell.w, cell.h, photo);
    ctx.drawImage(photo.image, sx, sy, sw, sh, cell.x, cell.y, cell.w, cell.h);
    if (p.photos.length > 1) {
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 6;
      ctx.strokeRect(cell.x, cell.y, cell.w, cell.h);
    }
  });
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  [[0, 0.75], [0.3, 0.25], [0.55, 0.55], [1, 0.95]].forEach(([at, alpha]) => shade.addColorStop(at, `rgba(2,6,23,${alpha})`));
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);

  // Shrinks the text until it fits
  const text = (value: string, x: number, y: number, size: number, width: number, color = p.color, weight = 700) => {
    let s = Math.round(size);
    font(s, weight);
    while (s > 14 && ctx.measureText(value).width > width) font(--s, weight);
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
    if (image) return inside(image, x, y, 220 * u);
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(x, y, 100 * u, 0, 2 * Math.PI);
    ctx.fill();
    text(name.slice(0, 1).toUpperCase(), x, y, 100 * u, 150 * u, "#ffffff");
  };

  // A sparring poster already has the logo beside the score
  if (p.logo && !p.sparring) inside(p.logo, W / 2, 110 * u, 150 * u);
  text(p.title, W / 2, 250 * u, 96 * u, W - 100);
  text(p.subtitle, W / 2, 330 * u, 34 * u, W - 100, p.color, 400);

  // Hashtag at the bottom, sponsors above it
  const hashtagY = H - 70 * u;
  text("#JoinTheGame", W / 2, hashtagY, 60 * u, W - 100, p.accent);
  const sponsors = p.sponsors.filter((s) => s.logo || s.name.trim());
  if (sponsors.length > 0) {
    const slot = Math.min(240 * u, (W - 80) / sponsors.length);
    text(p.sponsorLabel.toUpperCase(), W / 2, hashtagY - 190 * u, 22 * u, W - 100, p.color, 400);
    sponsors.forEach((s, i) => {
      const x = W / 2 + (i - (sponsors.length - 1) / 2) * slot;
      const name = s.name.trim();
      if (s.logo) inside(s.logo, x, hashtagY - 130 * u, Math.min(90 * u, slot - 20));
      if (name) text(name, x, hashtagY - (s.logo ? 68 : 120) * u, 26 * u, slot - 12);
    });
  }

  // Score and scorers sit in the middle of the room that is left
  const top = 380 * u;
  const bottom = hashtagY - (sponsors.length > 0 ? 220 : 60) * u;
  const line = 44 * u;
  const room = Math.max(1, Math.floor((bottom - top - 300 * u) / line));
  const columns = p.scorers.length > room ? 2 : 1;
  const rows = Math.min(room, Math.ceil(p.scorers.length / columns));
  const badgeY = top + Math.max(0, (bottom - top - 300 * u - rows * line) / 2) + 110 * u;
  const side = 330 * u;

  // An internal match is between our own teams, so no second club logo
  if (p.sparring) {
    badge(p.logo, p.sides[0], W / 2 - side, badgeY);
    badge(p.opponentLogo, p.sides[1], W / 2 + side, badgeY);
  }
  const hasScore = p.score[0] !== "" || p.score[1] !== "";
  text(hasScore ? `${p.score[0] || "-"}  :  ${p.score[1] || "-"}` : "VS", W / 2, badgeY, 150 * u, 420 * u);
  const nameX = p.sparring ? side : 270 * u;
  text(p.sides[0], W / 2 - nameX, badgeY + 160 * u, 46 * u, 360 * u);
  text(p.sides[1], W / 2 + nameX, badgeY + 160 * u, 46 * u, 360 * u);

  p.scorers.slice(0, rows * columns).forEach((s, i) => {
    const x = W / 2 + (columns === 2 ? (i < rows ? -1 : 1) * W * 0.22 : 0);
    text(`⚽ ${s.name}${s.goals !== null ? ` (${s.goals})` : ""}`, x, badgeY + 230 * u + (i % rows) * line, 34 * u, columns === 2 ? W * 0.42 : W - 160, p.color, 400);
  });

  return canvas.toDataURL("image/png");
}
