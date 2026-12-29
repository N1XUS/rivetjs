import type { Router } from "@rivetjs/cdk/links";

/** A yes or no that an app gives as it is or as a function. */
export type Flag = boolean | (() => boolean | undefined);

/** What decides how a link leaves the page one is on. */
export interface LinkTarget {
  /** Address of the page the link leads to. */
  href?: string | undefined;
  /** Window the app asked for, which then stays. */
  target?: string | undefined;
  /** Loads the document anew in place of a quiet change of the page. */
  forceReload?: boolean | undefined;
}

/** Lets the browser itself follow a link. */
export const NATIVE_ROUTER: Router = { isNative: true };

/** An address on another site, which opens in a tab of its own. */
const OTHER_SITE = /^https?:\/\//i;

/** Reads a yes or no in either form. */
export const isSet = (flag: Flag | undefined): boolean => !!(typeof flag === "function" ? flag() : flag);

/** Attributes of a link that leaves the site or loads the document anew. */
export function linkExtras({ href, target, forceReload }: LinkTarget): Record<string, string> {
  const extras: Record<string, string> = {};
  if (OTHER_SITE.test(href ?? "") && !target) {
    extras.target = "_blank";
    extras.rel = "noopener noreferrer";
  }
  if (forceReload) extras["data-rivet-reload"] = "";
  return extras;
}
