import { cloneWithoutIds } from "../gestures/index.tsx";

/** What a picture keeps of its element: only what its look hangs on. */
const KEPT = /^(class|style|data-.*|aria-(selected|expanded))$/;
/** Names that would make a picture a part of the sentence. */
const PART_NAMES = ["data-rule-word", "data-rule-slot", "data-rule-option"];

/** Copies an element so that nothing finds or reads the copy. */
const copyOf = (element: HTMLElement): HTMLElement => {
  const ghost = cloneWithoutIds(element);
  for (const { name } of [...ghost.attributes]) if (!KEPT.test(name)) ghost.removeAttribute(name);
  for (const name of PART_NAMES) ghost.removeAttribute(name);
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
  return ghost;
};

/** A picture of an element where it is seen now, for the layer that lies at `origin`. */
export function ghostOf(element: HTMLElement, box: DOMRect, origin: DOMRect): HTMLElement {
  const ghost = copyOf(element);
  const { direction, opacity } = getComputedStyle(element);
  ghost.dir = direction;
  // One that is still growing keeps its own size (rounded, so a pixel more) and is drawn smaller: its words break where they did.
  const size = element.offsetWidth ? box.width / element.offsetWidth : 1;
  const isScaled = Math.abs(size - 1) > 0.02;
  const [wide, high] = isScaled ? [element.offsetWidth + 1, element.offsetHeight] : [box.width, box.height];
  Object.assign(ghost.style, {
    position: "absolute",
    boxSizing: "border-box",
    left: `${box.left - origin.left - (wide - box.width) / 2}px`,
    top: `${box.top - origin.top - (high - box.height) / 2}px`,
    width: `${wide}px`,
    height: `${high}px`,
    scale: isScaled ? size.toFixed(4) : "",
    margin: "0",
    opacity,
  });
  return ghost;
}
