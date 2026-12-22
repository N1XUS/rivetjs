/** `If-None-Match` (a list, `*`, weak or strong tags) matches `etag` (weak comparison, as for GET). */
export function etagMatches(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  if (header.trim() === "*") return true;
  const opaque = (tag: string) => tag.trim().replace(/^W\//, "");
  const own = opaque(etag);
  return header.split(",").some((tag) => opaque(tag) === own);
}

/** If-None-Match takes precedence, even when none of the supplied tags match. */
export function notModified(etag: string, modifiedAt: number, match: string | null | undefined, since: string | null | undefined): boolean {
  if (match != null) return etagMatches(match, etag);
  return since != null && modifiedAt <= Date.parse(since);
}

/** Headers a 304 repeats (RFC 9110 15.4.5). */
export const KEPT_304 = new Set(["cache-control", "etag", "last-modified", "vary", "expires", "content-location"]);
