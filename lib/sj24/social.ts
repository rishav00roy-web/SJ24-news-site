/**
 * SJ24's own accounts. One list for the icons in the top bar and footer and for
 * `sameAs` in the homepage's structured data, which lets search engines and AI
 * agents confirm these profiles and sj24.in are the same organisation.
 *
 * Paste each full address (https://…) when the account exists. Leave null until
 * then: a placeholder would tell agents the wrong thing, so null profiles are
 * left out of sameAs and their icons link nowhere.
 */
type Network = "Facebook" | "YouTube" | "X" | "Instagram" | "WhatsApp";

export const SOCIAL: Record<Network, string | null> = {
  Facebook: null,
  YouTube: null,
  X: null,
  Instagram: null,
  WhatsApp: null,
};

/** The profiles that exist, for sameAs. */
export const SAME_AS: string[] = Object.values(SOCIAL).filter((u): u is string => Boolean(u));
