const SPACE = /\s*/y;
const ANGLE_ADDRESS = /<[^>\n]*>/y;
const PLAIN_ADDRESS = /(?:[^\s()\\]|\\.|\((?:[^\s()\\]|\\.)*\))*/y;
const TITLE_AND_END = /(?:\s+("[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/y;
const TITLE_ALONE = /("[^"]*"|'[^']*'|\([^)]*\))\s*\)/y;
const ESCAPED = /\\([!"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~])/g;

const SAFE_SCHEMES = ["http", "https", "mailto", "tel"];

/** What stands in the round brackets of a link or an image. */
export interface LinkTarget {
  /** The place after the closing bracket, where reading goes on. */
  end: number;
  /** The address as it was written, not checked yet. */
  href: string;
  /** The words in quotes after the address, without the quotes. */
  title: string | undefined;
}

/**
 * Lets an address through that is safe in a page: http, https, mailto, tel, or one without a scheme. Any other, such as
 * `javascript:` or `data:`, gives `undefined`.
 */
export function safeUrl(url: string): string | undefined {
  const trimmed = url.trim();
  // Browsers ignore control characters and spaces in a scheme: "java\tscript:" is one.
  const probe = trimmed.replace(/[\u0000-\u0020\u007f]/g, "").toLowerCase();
  const scheme = /^([a-z][a-z0-9+.-]*):/.exec(probe)?.[1];
  return !scheme || SAFE_SCHEMES.includes(scheme) ? trimmed : undefined;
}

/**
 * Reads `(address "title")` at this place. Step by step and not with one pattern: its runs of spaces next to each other took quadratic
 * time on `"[a](" + " ".repeat(n)`.
 */
export function readTarget(src: string, at: number): LinkTarget | undefined {
  if (src[at] !== "(") return undefined;
  const from = at + 1 + matchAt(SPACE, src, at + 1)![0].length;
  const found =
    addressAt(ANGLE_ADDRESS, src, from) ??
    addressAt(PLAIN_ADDRESS, src, from) ??
    (from > at + 1 ? titleAt(src, from) : undefined);
  if (!found) return undefined;
  const address = found.href.startsWith("<") ? found.href.slice(1, -1) : found.href;
  return { end: found.end, href: address.replace(ESCAPED, "$1"), title: found.title?.slice(1, -1) };
}

/** Reads an address of one form, with the title and the bracket after it. */
function addressAt(form: RegExp, src: string, from: number): LinkTarget | undefined {
  const href = matchAt(form, src, from)?.[0];
  if (href === undefined) return undefined;
  const rest = matchAt(TITLE_AND_END, src, from + href.length);
  return rest ? { end: from + href.length + rest[0].length, href, title: rest[1] } : undefined;
}

/** Reads a title without an address before it: `( "title")`. */
function titleAt(src: string, from: number): LinkTarget | undefined {
  const rest = matchAt(TITLE_ALONE, src, from);
  return rest ? { end: from + rest[0].length, href: "", title: rest[1] } : undefined;
}

/** Matches a sticky pattern at one place of the text. */
function matchAt(pattern: RegExp, src: string, at: number): RegExpExecArray | null {
  pattern.lastIndex = at;
  return pattern.exec(src);
}
