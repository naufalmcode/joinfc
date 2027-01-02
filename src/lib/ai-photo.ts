// Words and pixels for changing photos with AI. No "@/" imports, so the tests
// can load this file directly.

export type Rgb = readonly [number, number, number];
const KEYS = [
  { name: "magenta", hex: "#FF00FF", rgb: [255, 0, 255] },
  { name: "green", hex: "#00FF00", rgb: [0, 255, 0] },
  { name: "blue", hex: "#0000FF", rgb: [0, 0, 255] },
] as const satisfies readonly { name: string; hex: string; rgb: Rgb }[];
export type KeyColour = (typeof KEYS)[number];

const distance = (data: Uint8ClampedArray, p: number, c: Rgb) => Math.hypot(data[p * 4] - c[0], data[p * 4 + 1] - c[1], data[p * 4 + 2] - c[2]);

/** The colour to mark a background with: the one the picture has least of. */
export function keyColour(data: Uint8ClampedArray): KeyColour {
  const used = KEYS.map((key) => {
    let n = 0;
    for (let p = 0; p < data.length / 4; p++) if (data[p * 4 + 3] > 0 && distance(data, p, key.rgb) < 150) n++;
    return n;
  });
  return KEYS[used.indexOf(Math.min(...used))];
}

/** Ready-made wishes; English works best. The admin can change every word. */
export const PHOTO_PROMPTS = {
  cutout: (colour: string) =>
    `Replace only the background of this logo with one flat, solid, pure ${colour} colour. Also fill every see-through gap and hole between letters and shapes where the background shows. ` +
    `Do not redraw, change, move, resize, crop or remove any part of the logo: keep every letter, line, outline, small detail and colour exactly as it is, including white parts that belong to the logo. ` +
    `Clean sharp edges, no shadow, no glow, no gradient, no border.`,
  stadium: () => "Replace the background with a football stadium at night with bright floodlights. Keep the people, their faces, clothes and poses exactly the same.",
  bright: () => "Make this photo brighter and clearer with natural colours and good contrast. Keep the people, their faces and everything else exactly the same.",
  cinematic: () => "Give this photo a dramatic cinematic sports look with deep shadows and strong light. Keep the people, their faces, clothes and poses exactly the same.",
  tidy: () => "Remove the distracting people and objects in the background and fill the space naturally. Keep the main people, their faces, clothes and poses exactly the same.",
} as const;
export type PhotoWish = keyof typeof PHOTO_PROMPTS;
export const PROMPT_MAX = 1000;

/** What is sent (the model takes pictures under 512) and what is asked for, in the picture's shape. */
export function editSize(width: number, height: number): { input: [number, number]; output: [number, number] } {
  const long = Math.max(width, height);
  const small = Math.min(1, 504 / long);
  const output = (n: number) => Math.max(256, Math.round((n * 1024) / long / 16) * 16);
  return { input: [Math.max(1, Math.round(width * small)), Math.max(1, Math.round(height * small))], output: [output(width), output(height)] };
}

/**
 * The model draws a logo again, never quite the same. So its answer only tells
 * where the background is; what stays are the logo's own pixels. Null when the
 * answer has no marked background, or nothing would be left.
 */
export function cutWithMask(original: Uint8ClampedArray, painted: Uint8ClampedArray, width: number, height: number, key: Rgb): Uint8ClampedArray<ArrayBuffer> | null {
  const edge: number[] = [];
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1);
  const marked = edge.filter((p) => distance(painted, p, key) < 130);
  if (marked.length < edge.length * 0.4) return null;
  // The colour as the model really painted it
  const middle = (c: number) => marked.map((p) => painted[p * 4 + c]).sort((a, b) => a - b)[marked.length >> 1];
  const colour: Rgb = [middle(0), middle(1), middle(2)];

  const result = new Uint8ClampedArray(original);
  let left = 0;
  for (let p = 0; p < width * height; p++) {
    const keep = Math.min(1, Math.max(0, (distance(painted, p, colour) - 60) / 70));
    result[p * 4 + 3] = Math.round(original[p * 4 + 3] * keep);
    if (result[p * 4 + 3] > 127) left++;
  }
  return left < width * height * 0.01 ? null : result;
}
