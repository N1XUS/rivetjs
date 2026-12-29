/** Where the cookies of a request can be read: the object of the router, or the header itself. */
export type CookieSource =
  | string
  | {
      /** Looks up one cookie of the request by name. */
      get: (name: string) => string | undefined;
    }
  | null
  | undefined;

/** What the last visit left behind, ready to be spread on `AppLayout`. */
export interface RememberedLayout {
  /** Whether the menu stood open. */
  defaultOpen?: boolean;
  /** Whether the panel on the other side stood open. */
  defaultAsideOpen?: boolean;
  /** Width of the menu in pixels. */
  menuWidth?: number;
  /** Width of the panel on the other side in pixels. */
  asideWidth?: number;
}

/** Names of the cookies a layout writes. */
export const COOKIES = {
  menu: "sidebar_state",
  aside: "aside_state",
  menuWidth: "sidebar_width",
  asideWidth: "aside_width",
} as const;

/** Mark on a layout that the script in the head has put back as the last visit left it. */
export const REMEMBERED = "data-remembered";

/** Keeps every cookie of a layout for a week. */
const SECONDS = 60 * 60 * 24 * 7;

/** Writes one cookie of the layout for the next visit. */
export const remember = (name: string, value: string | number | boolean): void =>
  void (document.cookie = `${name}=${value}; path=/; max-age=${SECONDS}`);

/** Looks up one cookie, in whichever form the request has them. */
function read(source: CookieSource, name: string): string | undefined {
  if (!source) return undefined;
  if (typeof source !== "string") return source.get(name);
  const pair = source.split(";").find((part) => part.trim().startsWith(`${name}=`));
  return pair?.slice(pair.indexOf("=") + 1).trim();
}

/** Reads a cookie that says yes or no, `undefined` for anything else. */
function readFlag(source: CookieSource, name: string): boolean | undefined {
  const value = read(source, name);
  return value === "true" || (value === "false" ? false : undefined);
}

/** Reads a cookie with a width, `undefined` when it is not one. */
const readWidth = (source: CookieSource, name: string): number | undefined =>
  Number.parseFloat(read(source, name) ?? "") || undefined;

/** Reads what the last visit left behind: `<AppLayout {...rememberedLayout(cookies)}>`. Unknown things are left out. */
export function rememberedLayout(source: CookieSource): RememberedLayout {
  const all = {
    defaultOpen: readFlag(source, COOKIES.menu),
    defaultAsideOpen: readFlag(source, COOKIES.aside),
    menuWidth: readWidth(source, COOKIES.menuWidth),
    asideWidth: readWidth(source, COOKIES.asideWidth),
  };
  return Object.fromEntries(Object.entries(all).filter(([, value]) => value !== undefined));
}
