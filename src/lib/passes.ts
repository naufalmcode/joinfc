// The kinds of passes, chosen from where the ball is and where it goes. Pure
// functions only, no "@/" imports, so the tests can load this file.
type Spot = [number, number];

export type PassKind = "short" | "ping" | "through" | "lob" | "long" | "lowCross" | "highCross" | "cutback" | "shot";
/** These go over the opponents; all others stay on the ground and go between them. */
export const LOFTED: readonly string[] = ["lob", "long", "highCross"];

/** Both places are seen from the own goal of the team with the ball. */
export function passKind([x, y]: Spot, [toX, toY]: Spot): PassKind {
  const length = Math.hypot(toX - x, (toY - y) * 1.4);
  const wide = Math.abs(x - 0.5) > 0.24 && y > 0.6;
  if (wide && Math.abs(toX - 0.5) < 0.2 && toY > 0.66 && length > 0.18) return toY < y - 0.03 ? "cutback" : length > 0.34 ? "highCross" : "lowCross";
  if (length > 0.58) return toY > 0.68 && toY - y > 0.25 ? "lob" : "long";
  if (toY - y > 0.12 && toY > 0.6) return "through";
  return length > 0.34 ? "ping" : "short";
}
