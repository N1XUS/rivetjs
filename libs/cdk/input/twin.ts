// A field once more, exactly over the first: for words or dots that have to move or fade while the field itself goes on. The browser lays out
// both, so any font, size, padding, spacing, alignment, height or zoom gives the same places and no number of a style is known here.
//
// - It lives for a few tenths of a second and is out of reach: `inert`, hidden from a screen reader, without name, id or label, and marked for
//   password managers to skip.
// - It shows what the field draws inside. `showText` takes the fill and the frame away.
export interface TwinOptions {
  /** @default the type of the field */
  type?: string;
  /** @default the text of the field */
  value?: string;
  /** How far a long text is scrolled. @default as the field */
  scroll?: number;
  /** Under the field instead of over it. */
  isUnder?: boolean;
}

/** What the look of a text depends on beside its styles, and `class` for the pseudo elements of a browser (its own clear button). */
const KEPT = new Set(["class", "type", "dir", "lang", "size"]);
const SIDES = ["top", "right", "bottom", "left"] as const;

const PLACE = {
  position: "absolute",
  inset: "auto",
  left: "0",
  top: "0",
  margin: "0",
  "pointer-events": "none",
  transition: "none",
  animation: "none",
  "view-transition-name": "none",
  "anchor-name": "none",
};

const TEXT_ONLY = {
  "background-color": "transparent",
  "background-image": "none",
  "border-color": "transparent",
  "box-shadow": "none",
  "outline-color": "transparent",
  "backdrop-filter": "none",
  transition: "none",
};

const write = (element: HTMLElement, styles: Record<string, string>): void => {
  for (const [name, value] of Object.entries(styles)) element.style.setProperty(name, value, "important");
};

/** Pixels of a computed style. */
export const px = (look: CSSStyleDeclaration, name: string): number => parseFloat(look.getPropertyValue(name)) || 0;

export function twinOf(input: HTMLInputElement, options: TwinOptions = {}): HTMLInputElement {
  const look = getComputedStyle(input);
  const twin = input.cloneNode(false) as HTMLInputElement;
  for (const name of twin.getAttributeNames()) if (!KEPT.has(name)) twin.removeAttribute(name);
  for (const name of look) twin.style.setProperty(name, look.getPropertyValue(name), "important");
  twin.type = options.type ?? input.type;
  twin.autocomplete = "off";
  twin.setAttribute("data-lpignore", "true");
  twin.setAttribute("data-1p-ignore", "");
  twin.setAttribute("aria-hidden", "true");
  twin.value = options.value ?? input.value;
  twin.readOnly = true;
  twin.tabIndex = -1;
  twin.inert = true;
  write(twin, PLACE);
  if (options.isUnder) input.before(twin);
  else input.after(twin);
  const box = input.getBoundingClientRect();
  const own = twin.getBoundingClientRect();
  // Rects carry the zoom of the page, styles do not.
  const isBorderBox = look.boxSizing === "border-box";
  const width =
    px(look, "width") +
    (isBorderBox ? 0 : px(look, "padding-left") + px(look, "padding-right") + px(look, "border-left-width") + px(look, "border-right-width"));
  const zoom = box.width / width || 1;
  write(twin, { left: `${(box.left - own.left) / zoom}px`, top: `${(box.top - own.top) / zoom}px` });
  twin.scrollLeft = options.scroll ?? input.scrollLeft;
  return twin;
}

/** Only the text of a field is drawn, not its fill and frame. Returns the way back. */
export function showText(input: HTMLInputElement): () => void {
  const own = Object.keys(TEXT_ONLY).map((name) => [name, input.style.getPropertyValue(name), input.style.getPropertyPriority(name)] as const);
  write(input, TEXT_ONLY);
  return () => {
    for (const [name, value, priority] of own) input.style.setProperty(name, value, priority);
    if (!input.getAttribute("style")) input.removeAttribute("style");
  };
}

/** Does a field draw nothing but its text? */
export function isBare(input: HTMLInputElement): boolean {
  const look = getComputedStyle(input);
  return (
    /^(transparent|.*[,/]\s*0\))$/.test(look.backgroundColor) &&
    look.backgroundImage === "none" &&
    look.boxShadow === "none" &&
    !SIDES.some((side) => px(look, `border-${side}-width`)) &&
    (look.outlineStyle === "none" || !px(look, "outline-width"))
  );
}
