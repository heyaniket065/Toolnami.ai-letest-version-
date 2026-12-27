export const SITE_URL = "https://toolnami.ai.studio";
export const SITE_NAME = "ToolNami";

/**
 * Fallback/brand Open Graph image used for social link previews (WhatsApp, LinkedIn, X, Facebook).
 * Currently points to Aniket Bhalerao's verified creator portrait already stored in /public.
 * To use a custom 1200x630 banner later, place it at /public/og-cover.jpg and change this path to "/og-cover.jpg".
 */
export const DEFAULT_OG_IMAGE_PATH =
  "/assets/aistudio/file_00000000ef308230860533e68803beb0_b1e5b74e.png";

export const DEFAULT_OG_IMAGE_URL = `${SITE_URL}${DEFAULT_OG_IMAGE_PATH}`;
export const DEFAULT_OG_IMAGE_ALT =
  "ToolNami by Aniket Bhalerao (LuminaLM) — Free Online Tools & 24 Browser Games";

export function toAbsoluteUrl(pathOrUrl?: string | null): string {
  if (!pathOrUrl) return DEFAULT_OG_IMAGE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${normalized}`;
}
