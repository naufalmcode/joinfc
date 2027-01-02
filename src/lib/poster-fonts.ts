// The fonts of the poster. They come with the site and load only when one is chosen.
import {
  Anton, Bangers, Bebas_Neue, Black_Ops_One, Bungee, Graduate, Orbitron, Oswald, Pacifico, Permanent_Marker, Playfair_Display, Poppins, Racing_Sans_One, Russo_One, Teko,
} from "next/font/google";
import type { PosterFont } from "@/lib/poster-style";

const anton = Anton({ weight: "400", subsets: ["latin"], preload: false });
const bangers = Bangers({ weight: "400", subsets: ["latin"], preload: false });
const bebas = Bebas_Neue({ weight: "400", subsets: ["latin"], preload: false });
const black = Black_Ops_One({ weight: "400", subsets: ["latin"], preload: false });
const bungee = Bungee({ weight: "400", subsets: ["latin"], preload: false });
const graduate = Graduate({ weight: "400", subsets: ["latin"], preload: false });
const orbitron = Orbitron({ subsets: ["latin"], preload: false });
const oswald = Oswald({ subsets: ["latin"], preload: false });
const pacifico = Pacifico({ weight: "400", subsets: ["latin"], preload: false });
const marker = Permanent_Marker({ weight: "400", subsets: ["latin"], preload: false });
const playfair = Playfair_Display({ subsets: ["latin"], preload: false });
const poppins = Poppins({ weight: ["400", "700"], subsets: ["latin"], preload: false });
const racing = Racing_Sans_One({ weight: "400", subsets: ["latin"], preload: false });
const russo = Russo_One({ weight: "400", subsets: ["latin"], preload: false });
const teko = Teko({ subsets: ["latin"], preload: false });

const families: Partial<Record<PosterFont, string>> = Object.fromEntries(
  Object.entries({ anton, bangers, bebas, black, bungee, graduate, orbitron, oswald, pacifico, marker, playfair, poppins, racing, russo, teko }).map(([id, font]) => [id, font.style.fontFamily]),
);

export const fontFamily = (font: PosterFont) => families[font] ?? (getComputedStyle(document.body).fontFamily || "sans-serif");

/** A canvas does not wait for a font, so it is fetched before it is drawn with. */
export const loadFont = (font: PosterFont) =>
  Promise.all([400, 700].map((weight) => document.fonts.load(`${weight} 40px ${fontFamily(font)}`, "Join FC 0123 VS"))).catch(() => []);
