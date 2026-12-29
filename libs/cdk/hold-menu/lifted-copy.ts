import { cloneWithoutIds } from "../gestures/index.tsx";

/** The copy of a trigger on top of the page, in two boxes that move for themselves. */
export interface LiftedCopy {
  /** The outer box, which hangs on the finger. */
  lift: HTMLElement;
  /** The inner box, which flies between the place of the trigger and the one over the page. */
  body: HTMLElement;
}

/** Styles the copy would have inherited in its old place. */
const INHERITED = ["color", "direction", "font", "letterSpacing", "lineHeight", "textAlign"] as const;

/** Builds the copy of a trigger and puts it into the layer, right before the menu. */
export function liftCopy(trigger: HTMLElement, layer: HTMLElement, menu: HTMLElement): LiftedCopy {
  const page = trigger.ownerDocument;
  const look = getComputedStyle(trigger);
  const lift = page.createElement("div");
  lift.setAttribute("data-hold-lift", "");
  lift.setAttribute("aria-hidden", "true");
  Object.assign(lift.style, { position: "absolute", left: "0", top: "0", pointerEvents: "none" });
  const body = page.createElement("div");
  body.setAttribute("data-hold-body", "");
  Object.assign(body.style, {
    width: `${trigger.offsetWidth}px`,
    height: `${trigger.offsetHeight}px`,
    transformOrigin: "0 0",
    borderRadius: look.borderRadius,
  });
  for (const name of INHERITED) body.style[name] = look[name];
  const copy = copyOf(trigger);
  body.append(copy);
  lift.append(body);
  layer.insertBefore(lift, menu);
  dress(copy, trigger);
  return { lift, body };
}

/** A copy without ids: labels and links must keep pointing at the original. */
function copyOf(trigger: HTMLElement): HTMLElement {
  const copy = cloneWithoutIds(trigger);
  copy.inert = true;
  // Two radios with one name: the second one would take the choice away from the first.
  for (const radio of copy.querySelectorAll("input[type=radio]")) radio.removeAttribute("name");
  redraw(copy, trigger);
  Object.assign(copy.style, {
    ...sizeOf(trigger),
    margin: "0",
    opacity: "1",
    scale: "none",
    boxSizing: "border-box",
  });
  return copy;
}

/** Fills the canvases of the copy: a clone of a canvas is empty. */
function redraw(copy: HTMLElement, trigger: HTMLElement): void {
  const drawings = trigger.querySelectorAll("canvas");
  for (const [i, canvas] of copy.querySelectorAll("canvas").entries()) {
    const drawing = drawings[i]!;
    if (drawing.width && drawing.height) canvas.getContext("2d")?.drawImage(drawing, 0, 0);
  }
}

/** With the part of a pixel that `offsetWidth` rounds off: an item as wide as its words would break them on another line. */
function sizeOf(element: HTMLElement): Record<"width" | "height", string> {
  const { offsetWidth, offsetHeight } = element;
  const style = getComputedStyle(element);
  /** The size of one side from css, or the rounded one when css has none. */
  const exact = (rounded: number, side: "width" | "height", around: readonly string[]): string => {
    let value = parseFloat(style[side]);
    if (style.boxSizing !== "border-box") {
      for (const at of around) value += pixels(style, `padding-${at}`) + pixels(style, `border-${at}-width`);
    }
    // An inline element has no size of its own there.
    return `${Math.abs(value - rounded) < 1 ? value : rounded}px`;
  };
  return {
    width: exact(offsetWidth, "width", ["left", "right"]),
    height: exact(offsetHeight, "height", ["top", "bottom"]),
  };
}

/** Reads a length from computed styles as a number. */
const pixels = (style: CSSStyleDeclaration, name: string): number => parseFloat(style.getPropertyValue(name));

/** What a rule or a variable from around the item may give to its content. */
const LOOK = [
  ...["color", "fontFamily", "fontSize", "fontWeight", "fontStyle", "lineHeight", "letterSpacing"],
  ...["textAlign", "textTransform", "whiteSpace"],
  ...["display", "flexDirection", "alignItems", "justifyContent", "columnGap", "rowGap"],
  ...["gridTemplateColumns", "maxWidth"],
  ...["paddingTop", "paddingRight", "paddingBottom", "paddingLeft"],
  ...["marginTop", "marginRight", "marginBottom", "marginLeft"],
  ...["borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth"],
  ...["borderTopStyle", "borderRightStyle", "borderBottomStyle", "borderLeftStyle"],
  ...["borderTopColor", "borderRightColor", "borderBottomColor", "borderLeftColor"],
  ...["borderTopLeftRadius", "borderTopRightRadius", "borderBottomRightRadius", "borderBottomLeftRadius"],
  ...["backgroundColor", "backgroundImage", "boxShadow", "fill", "stroke"],
] as const;
/** An item larger than this keeps the look of its own rules. */
const MOST_PARTS = 150;

/** The styles one element of the copy has to be told. */
type LookChange = Partial<Record<(typeof LOOK)[number], string>>;

/** On top of the page the copy is out of reach of the rules around the item. Where it looks different now, it is told what to look like. */
function dress(copy: HTMLElement, trigger: HTMLElement): void {
  const originals = trigger.querySelectorAll<HTMLElement>("*");
  if (originals.length > MOST_PARTS) return;
  const copies = copy.querySelectorAll<HTMLElement>("*");
  // First everything is read, then written.
  const changes: [HTMLElement, LookChange][] = [];
  for (const [i, original] of originals.entries()) {
    const change = changeOf(copies[i]!, original);
    if (change) changes.push([copies[i]!, change]);
  }
  for (const [element, change] of changes) Object.assign(element.style, { transition: "none" }, change);
}

/** What a copied element looks different in than its original, `undefined` when it is all the same. */
function changeOf(copy: HTMLElement, original: HTMLElement): LookChange | undefined {
  const is = getComputedStyle(copy);
  const was = getComputedStyle(original);
  let change: LookChange | undefined;
  for (const name of LOOK) if (is[name] !== was[name]) (change ??= {})[name] = was[name];
  return change;
}
