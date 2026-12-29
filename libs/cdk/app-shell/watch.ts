import { createPageWatch, turnPage } from "./page-turn.ts";
import { partSelector } from "./parts.ts";

/** What of a shell an app can change by itself, as far as its places are concerned. */
export type ShellChange = "page" | "branch" | "layout" | "direction";

/** Attributes of the shell that change its layout. */
const LAYOUT = [
  "variant",
  "open",
  "aside",
  "phone-open",
  "phone-aside",
  "links",
  "collapsible",
  "side",
  "size",
];
const WATCHED = [...LAYOUT.map((name) => `data-${name}`), "aria-current", "dir"];

/** Finds the shell and everything around it, where a page may say which way its words run. */
function pathTo(root: Element): Element[] {
  const path: Element[] = [];
  for (let node: Element | null = root; node; node = node.parentElement) path.push(node);
  return path;
}

/** Something that tells of changes in the page. */
export interface Watch {
  /** Forgets changes that the caller made and has dealt with. */
  forget: () => void;
  /** Stops watching the shell for good. */
  destroy: () => void;
}

/** Tells what one record is about, if it matters. */
function kindOf(record: MutationRecord, root: HTMLElement): ShellChange | undefined {
  const target = record.target as Element;
  if (record.type === "childList") {
    const nodes = [...record.addedNodes, ...record.removedNodes];
    const isPart = nodes.some((node) => node instanceof Element && node.matches(partSelector("item")));
    return isPart ? "branch" : undefined;
  }
  if (record.attributeName === "dir") return target.contains(root) ? "direction" : undefined;
  if (record.attributeName === "aria-current")
    return target.matches(partSelector("row")) ? "page" : undefined;
  if (target === root) return "layout";
  return record.attributeName === "data-open" && target.matches(partSelector("item")) ? "branch" : undefined;
}

/**
 * Tells of changes that a framework or an app makes in the page: another page is open, a branch is out, the shell has another look. Called
 * before the next picture, so whoever hears it can still play the way from the old places. Lets the content of another page arrive as well.
 */
export function watchShell(root: HTMLElement, onChange: (kind: ShellChange) => void): Watch {
  const pages = createPageWatch(root);
  const observer = new MutationObserver((records) => {
    const kinds = new Set(records.map((record) => kindOf(record, root)));
    const kind = (["direction", "layout", "page", "branch"] as const).find((name) => kinds.has(name));
    if (kind) onChange(kind);
    turnPage(root, pages.read(records));
  });
  observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: WATCHED });
  for (const around of pathTo(root).slice(1)) observer.observe(around, { attributeFilter: ["dir"] });
  return {
    /** Drops what has been noted and not told yet. A page that came with it still arrives: a tap on a phone also shuts the menu. */
    forget: () => turnPage(root, pages.read(observer.takeRecords())),
    /** Stops the observer and everything it noted. */
    destroy: () => observer.disconnect(),
  };
}
