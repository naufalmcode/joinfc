// Makes the plain background around a logo see-through, without any service.
// Pure functions only, no "@/" imports, so the tests can load this file directly.

/** How far a colour may be from the background colour. */
const TOLERANCE = 48;

/**
 * Clears, from the edges inwards, what has the colour of the background. The
 * same colour enclosed by the logo stays. Nothing happens when the edge has no
 * single colour, as in a photo, or is see-through already.
 */
export function removeBackground(data: Uint8ClampedArray, width: number, height: number): void {
  const edge: number[] = [];
  for (let x = 0; x < width; x++) edge.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y++) edge.push(y * width, y * width + width - 1);

  const solid = edge.filter((p) => data[p * 4 + 3] > 0);
  if (solid.length < edge.length * 0.5) return;
  // The middle value of each colour is not thrown off by a logo touching the edge
  const colour = [0, 1, 2].map((c) => solid.map((p) => data[p * 4 + c]).sort((a, b) => a - b)[solid.length >> 1]);
  const like = (p: number) => Math.hypot(data[p * 4] - colour[0], data[p * 4 + 1] - colour[1], data[p * 4 + 2] - colour[2]) <= TOLERANCE;
  if (solid.filter(like).length < solid.length * 0.7) return;

  const seen = new Uint8Array(width * height);
  const queue = edge.slice();
  while (queue.length > 0) {
    const p = queue.pop()!;
    if (seen[p]) continue;
    seen[p] = 1;
    if (data[p * 4 + 3] > 0 && !like(p)) continue;
    data[p * 4 + 3] = 0;
    const x = p % width;
    if (x > 0) queue.push(p - 1);
    if (x < width - 1) queue.push(p + 1);
    if (p >= width) queue.push(p - width);
    if (p < width * (height - 1)) queue.push(p + width);
  }
}
