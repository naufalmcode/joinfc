// Draws the match poster to share, entirely in the browser.
import type { Scorer } from "@/lib/match-result";
import { fontFamily } from "@/lib/poster-fonts";
import { fontCss, type Part, type Writings } from "@/lib/poster-style";
import type { Box, Layer, Outline, Picture } from "@/lib/poster-layers";
import { cropFor, flowRows, photoCells, type Framing, type PosterLayout } from "@/lib/poster-layout";

/** `original` is the photo before AI changed it. */
export interface PosterPhoto extends Framing { image: HTMLImageElement; original?: HTMLImageElement }
export interface Sponsor { name: string; logo: Picture | null }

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
  logo: Picture | null;
  /** Only for a sparring match. */
  opponentLogo: Picture | null;
  sparring: boolean;
  styles: Writings;
  /** Around the logos. */
  logoOutline: Outline;
  /** Writing and pictures added by hand, drawn on top in this order. */
  layers: Layer[];
}

const silhouettes = new WeakMap<Picture, { key: string; canvas: HTMLCanvasElement }>();

/** The picture with a line around its shape, on a canvas that is `width` larger on every side. */
function outlined(image: Picture, w: number, h: number, outline: Outline, scale: number): HTMLCanvasElement {
  const t = outline.width;
  const key = `${Math.round(w)}x${Math.round(h)} ${t} ${outline.color} ${scale}`;
  const known = silhouettes.get(image);
  if (known?.key === key) return known.canvas;

  const make = () => {
    const c = document.createElement("canvas");
    c.width = Math.ceil((w + 2 * t) * scale);
    c.height = Math.ceil((h + 2 * t) * scale);
    const ctx = c.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    return [c, ctx] as const;
  };
  const [shape, shapeCtx] = make();
  shapeCtx.drawImage(image, t * scale, t * scale, w * scale, h * scale);
  shapeCtx.globalCompositeOperation = "source-in";
  shapeCtx.fillStyle = outline.color;
  shapeCtx.fillRect(0, 0, shape.width, shape.height);
  // The shape drawn all around a circle makes the line
  const [canvas, ctx] = make();
  for (let i = 0; i < 32; i++) ctx.drawImage(shape, Math.cos((i * Math.PI) / 16) * t * scale, Math.sin((i * Math.PI) / 16) * t * scale);
  ctx.drawImage(image, t * scale, t * scale, w * scale, h * scale);
  silhouettes.set(image, { key, canvas });
  return canvas;
}

/** Draws on the canvas, `scale` times as large, and says where the added layers ended up. */
export function drawPoster(canvas: HTMLCanvasElement, p: Poster, scale = 1): Box[] {
  const { width: W, height: H } = p;
  // Everything was drawn up for 1080 x 1350; shorter posters shrink it
  const u = Math.min(1, H / 1350);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.imageSmoothingQuality = "high";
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

  // Writes with its outline behind it
  const write = (value: string, x: number, y: number, color: string, outline: Outline, width?: number) => {
    if (outline.width > 0) {
      ctx.lineJoin = "round";
      ctx.strokeStyle = outline.color;
      ctx.lineWidth = 2 * outline.width * u;
      ctx.strokeText(value, x, y, width);
    }
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
  };
  // Shrinks the text until it fits
  const text = (part: Part, value: string, x: number, y: number, size: number, width: number, { color = p.styles[part].color, bold = p.styles[part].bold } = {}) => {
    const style = p.styles[part];
    const family = fontFamily(style.font);
    const font = (px: number) => { ctx.font = fontCss({ ...style, bold }, px, family); };
    let s = Math.round(size * style.size);
    font(s);
    while (s > 14 && ctx.measureText(value).width > width) font(--s);
    write(value, x, y, color, style.outline, width);
  };
  // A picture inside a square, keeping its shape
  const picture = (image: Picture, x: number, y: number, w: number, h: number, outline: Outline) => {
    if (outline.width === 0) return ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
    const t = outline.width;
    const edged = outlined(image, w, h, outline, scale);
    ctx.drawImage(edged, x - w / 2 - t, y - h / 2 - t, edged.width / scale, edged.height / scale);
  };
  const inside = (image: Picture, x: number, y: number, size: number) => {
    const scale = size / Math.max(image.width, image.height);
    picture(image, x, y, image.width * scale, image.height * scale, { ...p.logoOutline, width: p.logoOutline.width * u });
  };
  const badge = (image: Picture | null, name: string, x: number, y: number) => {
    if (image) return inside(image, x, y, 220 * u);
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.arc(x, y, 100 * u, 0, 2 * Math.PI);
    ctx.fill();
    text("sides", name.slice(0, 1).toUpperCase(), x, y, 100 * u, 150 * u, { color: "#ffffff" });
  };

  // A sparring poster already has the logo beside the score
  if (p.logo && !p.sparring) inside(p.logo, W / 2, 110 * u, 150 * u);
  text("title", p.title, W / 2, 250 * u, 96 * u, W - 100);
  text("subtitle", p.subtitle, W / 2, 330 * u, 34 * u, W - 100);

  // Hashtag at the bottom, sponsors above it
  const hashtagY = H - 70 * u;
  text("hashtag", "#JoinTheGame", W / 2, hashtagY, 60 * u, W - 100);
  // Each sponsor is its logo, a space, then its name, side by side in the middle
  const style = p.styles.sponsors;
  ctx.font = fontCss(style, Math.round(26 * u * style.size), fontFamily(style.font));
  const space = 16 * u;
  const sponsors = p.sponsors.filter((s) => s.logo || s.name.trim()).map((s) => {
    const name = s.name.trim();
    const scale = s.logo ? Math.min((140 * u) / s.logo.width, (80 * u) / s.logo.height) : 0;
    const logo = s.logo ? { image: s.logo, w: s.logo.width * scale, h: s.logo.height * scale } : null;
    const before = logo ? logo.w + (name ? space : 0) : 0;
    const textW = name ? Math.min(ctx.measureText(name).width, W - 80 - before) : 0;
    return { name, logo, textW, width: before + textW };
  });
  const places = flowRows(sponsors.map((s) => s.width), W - 80, 44 * u);
  const sponsorRows = places.length ? places.at(-1)!.row + 1 : 0;
  sponsors.forEach((s, i) => {
    const { x, row } = places[i];
    const left = W / 2 + x;
    const y = hashtagY - (95 + (sponsorRows - 1 - row) * 96) * u;
    if (s.logo) picture(s.logo.image, left + s.logo.w / 2, y, s.logo.w, s.logo.h, { ...p.logoOutline, width: p.logoOutline.width * u });
    if (s.name) text("sponsors", s.name, left + s.width - s.textW / 2, y, 26 * u, s.textW);
  });

  // Score and scorers sit in the middle of the room that is left
  const top = 380 * u;
  const bottom = hashtagY - (sponsorRows > 0 ? 160 + (sponsorRows - 1) * 96 : 60) * u;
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
  text("score", hasScore ? `${p.score[0] || "-"}  :  ${p.score[1] || "-"}` : "VS", W / 2, badgeY, 150 * u, 420 * u);
  const nameX = p.sparring ? side : 270 * u;
  text("sides", p.sides[0], W / 2 - nameX, badgeY + 160 * u, 46 * u, 360 * u);
  text("sides", p.sides[1], W / 2 + nameX, badgeY + 160 * u, 46 * u, 360 * u);

  p.scorers.slice(0, rows * columns).forEach((s, i) => {
    const x = W / 2 + (columns === 2 ? (i < rows ? -1 : 1) * W * 0.22 : 0);
    text("scorers", `⚽ ${s.name}${s.goals !== null ? ` (${s.goals})` : ""}`, x, badgeY + 230 * u + (i % rows) * line, 34 * u, columns === 2 ? W * 0.42 : W - 160);
  });

  // What was added by hand goes on top
  return p.layers.map((layer) => {
    const x = layer.x * W;
    const y = layer.y * H;
    let w = 0;
    let h = 0;
    if (layer.type === "image") {
      w = layer.size * Math.min(W, H);
      h = (w * layer.cut.image.height) / layer.cut.image.width;
      picture(layer.cut.image, x, y, w, h, { ...layer.outline, width: layer.outline.width * u });
    } else {
      const size = layer.size * u;
      ctx.font = fontCss(layer, size, fontFamily(layer.font));
      const lines = layer.text.split("\n");
      h = lines.length * size * 1.2;
      lines.forEach((line, i) => {
        w = Math.max(w, ctx.measureText(line).width);
        write(line, x, y - h / 2 + (i + 0.5) * size * 1.2, layer.color, layer.outline);
      });
    }
    return { id: layer.id, x: (x - w / 2) / W, y: (y - h / 2) / H, w: w / W, h: h / H };
  });
}
