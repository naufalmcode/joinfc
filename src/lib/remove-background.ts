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
}

export const DEFAULT_CUTOUT: CutoutOptions = { auto: true, tolerance: 48, everywhere: false, trim: 0 };

/** What was done by hand to each pixel; 0 is nothing. */
export const ERASED = 1;
export const RESTORED = 2;

/** Marks the colour at a place: where it is joined to that place, or everywhere. */
function mark(data: Uint8ClampedArray, width: number, height: number, colour: number[], seeds: number[], tolerance: number, everywhere: boolean): Uint8Array {
  const limit = tolerance * tolerance;
  const like = (p: number) => {
    const r = data[p * 4] - colour[0], g = data[p * 4 + 1] - colour[1], b = data[p * 4 + 2] - colour[2];
    return r * r + g * g + b * b <= limit;
  };
  const found = new Uint8Array(width * height);
  if (everywhere) {
    for (let p = 0; p < width * height; p++) if (like(p)) found[p] = 1;
    return found;
  }
  // Every pixel enters the queue once, so large pictures stay fast
  const queue = new Int32Array(width * height);
  let waiting = 0;
  const visit = (p: number) => {
    if (found[p] || (data[p * 4 + 3] > 0 && !like(p))) return;
    found[p] = 1;
    queue[waiting++] = p;
  };
  seeds.forEach(visit);
  while (waiting > 0) {
    const p = queue[--waiting];
    const x = p % width;
    if (x > 0) visit(p - 1);
    if (x < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p < width * (height - 1)) visit(p + width);
  }
  return found;
}

/** What a tap at x, y (in pixels) selects of what can still be seen: 1 is selected. */
export function selectColour(data: Uint8ClampedArray, width: number, height: number, x: number, y: number, tolerance: number, everywhere: boolean): Uint8Array {
  const p = y * width + x;
  if (data[p * 4 + 3] === 0) return new Uint8Array(width * height);
  const found = mark(data, width, height, [data[p * 4], data[p * 4 + 1], data[p * 4 + 2]], [p], tolerance, everywhere);
  for (let q = 0; q < found.length; q++) if (data[q * 4 + 3] === 0) found[q] = 0;
  return found;
}

/** Draws a round stroke into `hand` and answers which part of the picture it touched. */
export function stroke(hand: Uint8Array, width: number, height: number, from: readonly [number, number], to: readonly [number, number], radius: number, value: number) {
  const left = Math.max(0, Math.ceil(Math.min(from[0], to[0]) - radius)), right = Math.min(width - 1, Math.floor(Math.max(from[0], to[0]) + radius));
  const top = Math.max(0, Math.ceil(Math.min(from[1], to[1]) - radius)), bottom = Math.min(height - 1, Math.floor(Math.max(from[1], to[1]) + radius));
  if (right < left || bottom < top) return { x: 0, y: 0, width: 0, height: 0 };
  const dx = to[0] - from[0], dy = to[1] - from[1], length = dx * dx + dy * dy;
  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
    const along = length === 0 ? 0 : Math.min(1, Math.max(0, ((x - from[0]) * dx + (y - from[1]) * dy) / length));
    if (Math.hypot(x - from[0] - along * dx, y - from[1] - along * dy) <= radius) hand[y * width + x] = value;
  }
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/**
 * By default clears, from the edges inwards, what has the colour of the
 * background, and does nothing by itself when the edge has no single colour,
 * as in a photo, or is see-through already. `hand` holds ERASED and RESTORED
 * pixels: erased ones go before the edge is trimmed, restored ones always stay.
 */
export function removeBackground(data: Uint8ClampedArray, width: number, height: number, options: CutoutOptions = DEFAULT_CUTOUT, hand?: Uint8Array): void {
  const { tolerance, everywhere } = options;
  // Colours are read from the picture as it was, whatever has been cleared since
  const original = data.slice();

  function clear(colour: number[], seeds: number[]) {
    const found = mark(original, width, height, colour, seeds, tolerance, everywhere);
    for (let p = 0; p < width * height; p++) if (found[p]) data[p * 4 + 3] = 0;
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

  if (hand) for (let p = 0; p < hand.length; p++) if (hand[p] === ERASED) data[p * 4 + 3] = 0;

  for (let round = 0; round < options.trim; round++) {
    const rim: number[] = [];
    for (let p = 0; p < width * height; p++) {
      const x = p % width;
      const empty = (q: number) => data[q * 4 + 3] === 0;
      if (!empty(p) && ((x > 0 && empty(p - 1)) || (x < width - 1 && empty(p + 1)) || (p >= width && empty(p - width)) || (p < width * (height - 1) && empty(p + width)))) rim.push(p);
    }
    for (const p of rim) data[p * 4 + 3] = 0;
  }

  if (hand) for (let p = 0; p < hand.length; p++) if (hand[p] === RESTORED) data[p * 4 + 3] = original[p * 4 + 3];
}
