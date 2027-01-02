// Choosing positions in order of preference. Pure functions only, no "@/"
// imports, so the tests can load this file directly.

export type RankMode = "single" | "rankSome" | "rankAll";

/** Adds a position to the end of the list, or takes it out. */
export function pickPosition(list: string[], id: string, { single, goalkeeperId }: { single: boolean; goalkeeperId?: string }): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id);
  // The goalkeeper stands alone
  if (single || id === goalkeeperId) return [id];
  return [...list.filter((x) => x !== goalkeeperId), id];
}

/** The favourites, followed by everything not chosen yet. */
export const fillRest = (list: string[], all: string[]): string[] => [...list, ...all.filter((id) => !list.includes(id))];

export function rankingComplete(list: string[], mode: RankMode, outfieldCount: number, goalkeeperId?: string): boolean {
  if (goalkeeperId && list[0] === goalkeeperId) return list.length === 1;
  if (mode === "single") return list.length === 1;
  return mode === "rankAll" ? list.length === outfieldCount : list.length > 0;
}

const NAMES: Record<string, [string, string]> = {
  kiper: ["Penjaga gawang", "Goalkeeper"],
  cb: ["Bek tengah", "Centre back"],
  rb: ["Bek kanan", "Right back"],
  lb: ["Bek kiri", "Left back"],
  rwb: ["Bek sayap kanan", "Right wing back"],
  lwb: ["Bek sayap kiri", "Left wing back"],
  cdm: ["Gelandang bertahan", "Defensive midfielder"],
  cm: ["Gelandang tengah", "Central midfielder"],
  cam: ["Gelandang serang", "Attacking midfielder"],
  rm: ["Gelandang kanan", "Right midfielder"],
  lm: ["Gelandang kiri", "Left midfielder"],
  rw: ["Sayap kanan", "Right winger"],
  lw: ["Sayap kiri", "Left winger"],
  cf: ["Penyerang lubang", "Centre forward"],
  st: ["Striker, ujung tombak", "Striker"],
};

/** What a position code means, or "" for a position the admin named. */
export const positionLongName = (role: string | undefined, lang: string): string => NAMES[role ?? ""]?.[lang === "en" ? 1 : 0] ?? "";
