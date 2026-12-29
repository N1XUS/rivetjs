import { cloneWithoutIds } from "../gestures/utils.ts";
import { isLaidOut, partOf, partsOf, partSelector } from "./parts.ts";

/** What a person can press in a row. */
const PRESSABLE = "a[href], button";

/** The link or button of the page that each copy in "More" stands for. */
const originals = new WeakMap<Element, HTMLElement>();

/** Says for screen readers whether the pages of a copied item can be seen. */
const tellFold = (row: Element, item: Element): void =>
  row.setAttribute("aria-expanded", `${item.hasAttribute("data-open")}`);

/** Copies one tucked link with all that is below it, and notes what each part of the copy stands for. */
function copyOf(link: HTMLElement): HTMLElement {
  const copy = cloneWithoutIds(link);
  copy.removeAttribute("data-tucked");
  const own = link.querySelectorAll<HTMLElement>(PRESSABLE);
  copy.querySelectorAll(PRESSABLE).forEach((part, index) => {
    originals.set(part, own[index]!);
    if (part.hasAttribute("aria-expanded")) tellFold(part, part.closest(partSelector("item")) ?? copy);
  });
  return copy;
}

/** Fills the pages of "More" with the links that have no room now. Does nothing for any other item. */
export function fillMore(item: HTMLElement): void {
  const list = item.matches(partSelector("more")) && partOf(item, "more-list");
  if (!list) return;
  const links = partsOf(item.closest(partSelector("nav"))!, "item");
  list.replaceChildren(...links.filter((link) => link.hasAttribute("data-tucked")).map(copyOf));
}

/** Folds or unfolds the pages of a copied item, which only the copy shows. */
function foldCopy(row: Element): void {
  const item = row.closest(partSelector("item"))!;
  item.toggleAttribute("data-open");
  tellFold(row, item);
}

/**
 * Lets a press on a copy count for the link it stands for, with its handlers and the router of the app. A press with a key that opens
 * another tab stays with the browser. Tells whether the press was on a copy.
 */
export function pressOriginal(event: MouseEvent): boolean {
  const copy = (event.target as Element).closest(PRESSABLE);
  const original = copy && originals.get(copy);
  if (!original) return false;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return true;
  event.preventDefault();
  event.stopPropagation();
  if (copy.hasAttribute("aria-expanded")) foldCopy(copy);
  else original.click();
  return true;
}

/**
 * Puts links on top that have no room into "More", the last ones first. They carry `data-tucked`; the item "More" carries `data-empty`
 * while it has none. Returns whether something changed.
 */
export function tuckLinks(nav: HTMLElement): boolean {
  const more = partOf(nav, "more");
  if (!more) return false;
  const links = partsOf(nav, "item").filter(
    (item) => item !== more && !item.parentElement!.closest(partSelector("item")),
  );
  const before = links.map((link) => link.hasAttribute("data-tucked")).join();

  for (const link of links) link.removeAttribute("data-tucked");
  more.removeAttribute("data-empty");
  if (isLaidOut(more)) tuckBehind(nav, links, more);
  else more.setAttribute("data-empty", "");
  return before !== links.map((link) => link.hasAttribute("data-tucked")).join();
}

/** Finds the first link that has no room and tucks it with all behind it. */
function tuckBehind(nav: HTMLElement, links: readonly HTMLElement[], more: HTMLElement): void {
  const isRtl = getComputedStyle(nav).direction === "rtl";
  const { left, right } = nav.getBoundingClientRect();
  /** Tells how far an element reaches from the start of the bar. */
  const reachOf = (element: HTMLElement): number => {
    const rect = element.getBoundingClientRect();
    return isRtl ? right - rect.left : rect.right - left;
  };
  const room = right - left;
  const reaches = links.map(reachOf);
  if (!reaches.length || reaches.at(-1)! <= room + 0.5) return more.setAttribute("data-empty", "");
  const width = more.getBoundingClientRect().width;
  const first = reaches.findIndex((reach) => reach > room - width);
  links.slice(Math.max(0, first)).forEach((link) => link.setAttribute("data-tucked", ""));
}
