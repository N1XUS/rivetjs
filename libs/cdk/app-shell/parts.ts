/** Names of the parts that the engine looks for, as `data-shell-<name>` on elements of the app or of the ui. */
export type PartName =
  | "menu"
  | "menu-inner"
  | "page"
  | "aside"
  | "aside-inner"
  | "strip"
  | "strip-ground"
  | "room"
  | "title"
  | "corner"
  | "nav"
  | "item"
  | "row"
  | "branch"
  | "box"
  | "follow"
  | "fade"
  | "window"
  | "edge"
  | "dim"
  | "trigger"
  | "scroller"
  | "scrollbar"
  | "rim"
  | "more"
  | "more-list"
  | "flyout"
  | "flyout-name";

/** Selector of a part, with its value when only one kind is wanted. */
export const partSelector = (name: PartName, kind?: string): string =>
  kind === undefined ? `[data-shell-${name}]` : `[data-shell-${name}="${kind}"]`;

/** Finds the first part with this name. */
export const partOf = (root: Element, name: PartName, kind?: string): HTMLElement | null =>
  root.querySelector<HTMLElement>(partSelector(name, kind));

/** Finds all parts with this name, in the order of the page. */
export const partsOf = (root: Element, name: PartName, kind?: string): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(partSelector(name, kind)),
];

/** What stands for a row beside its words, as an icon does: a face, a logo or a dot. */
const PICTURE = `:first-child:not(:last-child):is(:empty, [aria-hidden="true"], [class~="avatar"], :has(> :is(svg, img)))`;

/** The words of a row: what is marked as such, or any text beside the picture that nobody marked. */
const WORDS = `${partSelector("fade", "words")}, [data-shell-row] > :is(span, div):not([data-shell-fade], [data-shell-follow], ${PICTURE})`;

/** What stands behind the words of a row: what is marked as such, or an icon at the end that nobody marked. */
const ENDS = `${partSelector("fade", "ends")}, ${partSelector("fade", "hover")}, ${partSelector("fade", "count")}, [data-shell-row] > :is(svg, img):not(:first-child, [data-shell-fade])`;

/** Tells whether a part waits for a pointer to show itself while there is one. Without one it is always there. */
export const waitsForPointer = (part: Element): boolean =>
  part.matches(partSelector("fade", "hover")) && !matchMedia("(hover: none)").matches;

/** Finds all icons, marks and buttons behind the words in the rows of a menu that people see now. */
export const endsIn = (root: Element): HTMLElement[] =>
  [...root.querySelectorAll<HTMLElement>(ENDS)].filter((end) => !waitsForPointer(end));

/** Finds all words in the rows of a menu, or in one row. */
export const wordsIn = (root: Element): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(WORDS)];

/** Finds what stands in the bar on top: an open panel of a phone takes the place of all but its own corner. */
export const barPartsOf = (root: Element): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(`${partSelector("strip")} > *`),
];

/** Finds the names in the bar that show only while the menu is open. */
export const namesInBar = (root: Element): HTMLElement[] => [
  ...root.querySelectorAll<HTMLElement>(`${partSelector("corner")}[data-name="open"] span`),
];

/** Finds the name of the app in the bar if the name of the page may take its place on a phone. The logo before it stays. */
export function givenNames(root: Element): HTMLElement[] {
  const brand = `${partSelector("corner", "menu")}:not([data-name="open"]):has(+ ${partSelector("title")})`;
  const words = `${brand} > :is(a, button) > :not(:first-child), ${brand} > :not(a, button, :first-child)`;
  return [...root.querySelectorAll<HTMLElement>(words)];
}

/** Finds what scrolls the page: an element of the shell that is marked for it, or the document. */
export const scrollerOf = (root: Element): HTMLElement =>
  partOf(root, "scroller") ?? (root.ownerDocument.scrollingElement as HTMLElement);

/** Tells whether the stylesheet gives an element a place on the page. */
export const isLaidOut = (element: Element): boolean => element.getClientRects().length > 0;

/** Tells whether an element has a place and keeps it: what lies in a closing branch is still seen, but on its way out. */
export const isStaying = (element: Element): boolean =>
  isLaidOut(element) && !element.closest('[data-moving="out"]');

/** Finds what leaves together with the bar: the ground under it, and the menu while its links stand in the bar. */
export const stripCompanions = (root: Element, isTop: boolean): HTMLElement[] =>
  [partOf(root, "strip-ground"), isTop ? partOf(root, "menu") : null].filter((part) => part !== null);

/** Finds the row that belongs to an item itself, not to one of the items in it. */
export const rowOf = (item: Element | null | undefined): HTMLElement | null =>
  item ? (partsOf(item, "row").find((row) => row.closest(partSelector("item")) === item) ?? null) : null;

/** Finds the item around an item. */
export const itemAround = (item: Element): HTMLElement | null =>
  item.parentElement?.closest<HTMLElement>(partSelector("item")) ?? null;
