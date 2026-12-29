/** Finds a colour that cannot be seen, as browsers write it. */
const CLEAR = /^transparent$|^rgba\(.*, 0\)$|\/ 0\)$/;
/** Parts a list of shadows, but not the numbers of a colour in it. */
const NEXT_SHADOW = /,(?![^(]*\))/;
/** A picture gets wider and narrower as a whole, and shows it like a ground does. */
const PICTURES = "img, video, canvas, picture, iframe";

/** Tells whether one of the shadows can be seen. */
const hasShadow = (shadows: string): boolean =>
  shadows !== "none" && shadows.split(NEXT_SHADOW).some((shadow) => !/rgba\([^)]*, 0\)|\/ 0\)/.test(shadow));

/** Tells whether an element draws a line at one of its edges. */
const hasLine = (style: CSSStyleDeclaration): boolean =>
  (["Top", "Right", "Bottom", "Left"] as const).some(
    (edge) => style[`border${edge}Width`] !== "0px" && !CLEAR.test(style[`border${edge}Color`]),
  );

/**
 * Tells whether one can see how wide an element is: it has a colour, a line or a shadow of its own, or is a picture. Of plain text nobody
 * sees that. Rows and cells of a table are left to their table.
 */
export function hasGround(element: HTMLElement): boolean {
  if (element.matches(PICTURES)) return true;
  const style = getComputedStyle(element);
  if (style.display.startsWith("table-")) return false;
  return (
    !CLEAR.test(style.backgroundColor) ||
    style.backgroundImage !== "none" ||
    hasLine(style) ||
    hasShadow(style.boxShadow)
  );
}
