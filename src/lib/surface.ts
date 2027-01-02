// The pitch an event is played on. Pure functions only, no "@/" imports.

export const SURFACES = ["grass", "synthetic"] as const;
export type Surface = (typeof SURFACES)[number];

/** A known surface, or null when none was chosen. */
export const cleanSurface = (value: unknown): Surface | null => SURFACES.find((s) => s === value) ?? null;
