// What the admin can put on a poster by hand: outlines, writing and pictures.
import type { CutoutOptions } from "@/lib/remove-background";

export type Picture = HTMLImageElement | HTMLCanvasElement;

/** A line around writing or a picture; width 0 means none. In poster pixels. */
export interface Outline { width: number; color: string }
export const NO_OUTLINE: Outline = { width: 0, color: "#000000" };
export const MAX_OUTLINE = 20;

/** A picture with its background removed, and what is needed to redo that. */
export interface Cutout {
  source: HTMLCanvasElement;
  options: CutoutOptions;
  image: HTMLCanvasElement;
  /** The picture before AI removed its background. */
  original?: HTMLCanvasElement;
}

/** x and y are the middle, from 0 to 1, so they survive another poster size. */
interface Placed { id: number; x: number; y: number; outline: Outline }
export type TextLayer = Placed & { type: "text"; text: string; size: number; bold: boolean; italic: boolean; color: string };
/** size is the width as a part of the poster's shorter side. */
export type ImageLayer = Placed & { type: "image"; size: number; cut: Cutout };
export type Layer = TextLayer | ImageLayer;

/** Where a layer was drawn, as parts of the poster. */
export interface Box { id: number; x: number; y: number; w: number; h: number }

export interface Outlines { logo: Outline; text: Outline; score: Outline }
export const NO_OUTLINES: Outlines = { logo: NO_OUTLINE, text: NO_OUTLINE, score: NO_OUTLINE };
