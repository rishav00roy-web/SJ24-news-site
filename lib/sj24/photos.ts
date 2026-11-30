/**
 * Story photos are shown with a plain <img srcset>: Wikimedia Commons already
 * serves ready-made sizes of every photo, so the browser fetches the one it
 * needs straight from there, with no resizing service of our own. Any other
 * photo (PIB, SJ24's own storage) is shown at the size it is.
 */

// Sizes Wikimedia keeps ready (its standard thumbnail widths), from thumb. or upload.wikimedia.org.
const COMMONS_WIDTHS = [330, 500, 960, 1280];
const COMMONS_THUMB =
  /^(https:\/\/(?:upload|thumb)\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/[^/]+\/)(\d+)px-([^/]+)$/;

export function photoSources(src: string): { src: string; srcSet?: string } {
  const m = src.match(COMMONS_THUMB);
  if (!m) return { src };
  const [, dir, stored, name] = m;
  // Never ask for more than the stored size: Wikimedia won't enlarge a photo.
  const widths = COMMONS_WIDTHS.filter((w) => w <= Number(stored));
  if (!widths.length) return { src };
  const at = (w: number) => `${dir}${w}px-${name}`;
  return { src: at(widths[widths.length - 1]), srcSet: widths.map((w) => `${at(w)} ${w}w`).join(", ") };
}

/** How wide each picture size shows, so the browser fetches no more than it needs. */
export const PHOTO_SIZES = {
  sm: "128px",
  md: "(max-width: 700px) 100vw, 420px",
  lg: "(max-width: 960px) 100vw, 820px",
} as const;
