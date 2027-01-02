// How each writing on a poster looks: font, size, colour and outline.
import { NO_OUTLINE, type Outline } from "./poster-layers.ts";

/** The names are the fonts' own, so they are the same in every language. */
export const POSTER_FONTS = [
  { id: "default", name: "Standar" }, { id: "anton", name: "Anton" }, { id: "bebas", name: "Bebas Neue" }, { id: "oswald", name: "Oswald" },
  { id: "teko", name: "Teko" }, { id: "black", name: "Black Ops One" }, { id: "bungee", name: "Bungee" }, { id: "russo", name: "Russo One" },
  { id: "racing", name: "Racing Sans One" }, { id: "graduate", name: "Graduate" }, { id: "orbitron", name: "Orbitron" }, { id: "poppins", name: "Poppins" },
  { id: "bangers", name: "Bangers" }, { id: "marker", name: "Permanent Marker" }, { id: "pacifico", name: "Pacifico" }, { id: "playfair", name: "Playfair Display" },
] as const;
export type PosterFont = (typeof POSTER_FONTS)[number]["id"];

/** The writings a poster always has. */
export const PARTS = ["title", "subtitle", "score", "sides", "scorers", "sponsors", "hashtag"] as const;
export type Part = (typeof PARTS)[number];
/** `size` is a factor: 1 is the usual size. */
export interface Writing { font: PosterFont; size: number; bold: boolean; italic: boolean; color: string; outline: Outline }
export type Writings = Record<Part, Writing>;

/** The turmeric yellow of the club's logo. */
export const CLUB_YELLOW = "#feaa03";

const usual = (bold: boolean, color = "#ffffff"): Writing => ({ font: "default", size: 1, bold, italic: false, color, outline: NO_OUTLINE });
export const NO_STYLES: Writings = {
  title: usual(true), subtitle: usual(false), score: usual(true), sides: usual(true), scorers: usual(false), sponsors: usual(true), hashtag: usual(true, CLUB_YELLOW),
};

/** Changes one writing, or all of them. */
export const restyle = (styles: Writings, part: Part | "all", patch: Partial<Writing>): Writings =>
  Object.fromEntries(PARTS.map((p) => [p, part === "all" || part === p ? { ...styles[p], ...patch } : styles[p]])) as Writings;

export const fontCss = ({ bold, italic }: { bold: boolean; italic: boolean }, size: number, family: string) =>
  `${italic ? "italic " : ""}${bold ? 700 : 400} ${size}px ${family}`;
