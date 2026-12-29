/** The host of a link without `www.`, or nothing for a relative or broken one. */
export const domainOf = (href: string | undefined): string | undefined => {
  if (!href) return undefined;
  try {
    return new URL(href).hostname.replace(/^www\./, "") || undefined;
  } catch {
    return undefined;
  }
};

/**
 * One letter that stands for a source without an icon, `"?"` without a text. Whole characters: an emoji is not cut in half and
 * `"ß"` gives one `"S"`. No locale, so that server and browser agree.
 */
export const initialOf = (text: string | undefined): string => {
  const first = text?.trim().codePointAt(0);
  if (first === undefined) return "?";
  return String.fromCodePoint(String.fromCodePoint(first).toUpperCase().codePointAt(0)!);
};
