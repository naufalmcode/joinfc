// The theme colours are chosen by the admin and can be too dark for text on
// the dark cards. Pure functions only, so the tests can load this file.

/** Tailwind's gray-800, the background of the cards. */
const CARD = "#1f2937";

const channels = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));

function luminance(color: string): number {
  const [r, g, b] = channels(color).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

/** Contrast between two #rrggbb colours, 1 to 21; 4.5 is comfortable for text. */
export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** The same colour, mixed with white only as far as needed to read it on a dark card. */
export function readableOnDark(color: string): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  let result = color;
  for (let white = 0.05; contrast(result, CARD) < 4.5 && white <= 1; white += 0.05) {
    result = "#" + channels(color).map((v) => Math.round(v + (255 - v) * white).toString(16).padStart(2, "0")).join("");
  }
  return result;
}
