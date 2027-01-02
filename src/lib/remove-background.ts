// Makes the background of a picture see-through, without any service.
// Pure functions only, no "@/" imports, so the tests can load this file directly.

export interface CutoutOptions {
  /** Finds a plain background around the picture by itself. */
  auto: boolean;
  /** How far a colour may be from the one being removed. */
  tolerance: number;
  /** Also where the picture encloses the colour, such as inside letters. */
  everywhere: boolean;
  /** Pixels taken off the edge of what is left, against a pale rim. */
  trim: number;
  /** Places tapped to remove; x and y from 0 to 1. */
  picks: { x: number; y: number }[];
}

export const DEFAULT_CUTOUT: CutoutOptions = { auto: true, tolerance: 48, everywhere: false, trim: 0, picks: [] };

/**
 * By default clears, from the edges inwards, what has the colour of the
 * background, and does nothing by itself when the edge has no single colour,
 * as in a photo, or is see-through already.
 */
export function removeBackground(data: Uint8ClampedArray, width: number, height: number, options: CutoutOptions = DEFAULT_CUTOUT): void {
  const { tolerance, everywhere } = options;
  // Colours are read from the picture as it was, whatever has been cleared since
  const original = data.slice();

  function clear(colour: number[], seeds: number[]) {
    const like = (p: number) => Math.hypot(original[p * 4] - colour[0], original[p * 4 + 1] - colour[1], original[p * 4 + 2] - colour[2]) <= tolerance;
    if (everywhere) {
      for (let p = 0; p < width * height; p++) if (like(p)) data[p * 4 + 3] = 0;
      return;
    }
    const seen = new Uint8Array(width * height);
    const queue = seeds.slice();
    while (queue.length > 0) {
      const p = queue.pop()!;
      if (seen[p]) continue;
      seen[p] = 1;
      if (original[p * 4 + 3] > 0 && !like(p)) continue;
      data[p * 4 + 3] = 0;
      const x = p % width;
      if (x > 0) queue.push(p - 1);
      if (x < width - 1) queue.push(p + 1);
      if (p >= width) queue.push(p - width);
      if (p < width * (height - 1)) queue.push(p + width);
    }
  }

  if (options.auto) {
    const edge: number[] = [];
    for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x);
    for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1);

    const solid = edge.filter((p) => original[p * 4 + 3] > 0);
    // The middle value of each colour is not thrown off by a logo touching the edge
    const colour = [0, 1, 2].map((c) => solid.map((p) => original[p * 4 + c]).sort((a, b) => a - b)[solid.length >> 1]);
    const plain = (p: number) => Math.hypot(original[p * 4] - colour[0], original[p * 4 + 1] - colour[1], original[p * 4 + 2] - colour[2]) <= DEFAULT_CUTOUT.tolerance;
    if (solid.length >= edge.length * 0.5 && solid.filter(plain).length >= solid.length * 0.7) clear(colour, edge);
  }

  const inside = (value: number, size: number) => Math.min(size - 1, Math.max(0, Math.floor(value * size)));
  for (const pick of options.picks) {
    const p = inside(pick.y, height) * width + inside(pick.x, width);
    if (original[p * 4 + 3] === 0) continue; // already see-through
    clear([original[p * 4], original[p * 4 + 1], original[p * 4 + 2]], [p]);
  }

  for (let round = 0; round < options.trim; round++) {
    const rim: number[] = [];
    for (let p = 0; p < width * height; p++) {
      const x = p % width;
      const empty = (q: number) => data[q * 4 + 3] === 0;
      if (!empty(p) && ((x > 0 && empty(p - 1)) || (x < width - 1 && empty(p + 1)) || (p >= width && empty(p - width)) || (p < width * (height - 1) && empty(p + width)))) rim.push(p);
    }
    for (const p of rim) data[p * 4 + 3] = 0;
  }
}
