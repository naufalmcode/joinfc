export const LOGO_NAME_MAX = 40;
/** About 2 MB of picture, which still fits in one request. */
export const LOGO_IMAGE_MAX = 3_000_000;
/** Longest side in pixels; "original" leaves it as it was uploaded. */
export const LOGO_RESOLUTIONS = ["original", "512", "1024", "2048"] as const;
export type LogoResolution = (typeof LOGO_RESOLUTIONS)[number];
export const LOGO_PATTERN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
