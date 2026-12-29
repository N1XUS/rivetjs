// The height of Tabs on its way from one panel to another. The layout has the new height at once; the edge of the content and everything
// below it get there with transforms. Where a painted box ends below (a card, a popover, the panel itself), or the tabs are centred, that
// height has to change for real: then the height of the panel is animated.
import { springValue, type Pose } from "../gestures/index.tsx";
import type { Loan } from "../selection-mark/lend.ts";
import { scaleOf } from "../selection-mark/look.ts";

export interface RoomPanel {
  element: HTMLElement;
  /** Height of the tabs while this panel is the chosen one. */
  full: number;
}

export interface Room {
  /** The height to be seen now. */
  get(): number;
  readonly isMoving: boolean;
  /**
   * The chosen panel lies in its place, others over it. Reads the page, so nothing of ours may be on it. `isReal`: known already that the
   * height has to change for real; left out, it is found out.
   */
  lay(chosen: RoomPanel, others: readonly RoomPanel[], isReal?: boolean): void;
  /** How everything looks at a height. */
  pose(height: number): ReturnType<Pose>;
  set(height: number): void;
  to(height: number, options: { stiffness: number; damping: number; velocity?: number; onRest?: () => void }): void;
  /** Forgets the way; the caller gives the styles back. */
  end(): void;
}

/** More children than this are not moved one by one: their panel is not cut then. */
const MANY = 40;

/** Ends below what it holds, for everybody to see. */
function isPainted(style: CSSStyleDeclaration): boolean {
  return (
    /absolute|fixed/.test(style.position) ||
    !/^(rgba\(0, 0, 0, 0\)|transparent)$/.test(style.backgroundColor) ||
    style.backgroundImage !== "none" ||
    style.boxShadow !== "none" ||
    parseFloat(style.borderBottomWidth) > 0 ||
    style.overflowY !== "visible"
  );
}

/** What follows on the page, up to the end of the box it is in. `undefined`: that box has to change its height. */
function below(start: HTMLElement): HTMLElement[] | undefined {
  const { body } = start.ownerDocument;
  const end = start.getBoundingClientRect().bottom - 1;
  const last = innerHeight + 200;
  const found: HTMLElement[] = [];
  for (let element = start; element !== body; element = element.parentElement!) {
    for (let next = element.nextElementSibling; next; next = next.nextElementSibling) {
      if (!(next instanceof HTMLElement)) continue;
      const { top } = next.getBoundingClientRect();
      if (top >= end && top < last && !/absolute|fixed/.test(getComputedStyle(next).position)) found.push(next);
    }
    const parent = element.parentElement;
    if (!parent) break;
    if (parent === body) continue;
    const style = getComputedStyle(parent);
    // It scrolls: its own height does not depend on us.
    if (/auto|scroll/.test(style.overflowY) && parent.scrollHeight > parent.clientHeight + 1) break;
    if (isPainted(style)) return undefined;
  }
  return found;
}

/** `zoom` of the element and of everything around it. A scaled box (`transform`) does not move what is outside it. */
const zoomOf = (element: HTMLElement): number => (element as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom ?? 1;

/** The box around the tabs keeps its middle, not its top. */
function isCentred(root: HTMLElement, panel: HTMLElement): boolean {
  const { marginBottom } = panel.style;
  const { top } = root.getBoundingClientRect();
  panel.style.marginBottom = `${parseFloat(getComputedStyle(panel).marginBottom) + 20}px`;
  const isMoved = Math.abs(root.getBoundingClientRect().top - top) > 1;
  panel.style.marginBottom = marginBottom;
  return isMoved;
}

/** Its lower end can be cut with transforms: a panel of plain blocks. */
function partsOf(panel: HTMLElement): HTMLElement[] {
  const parts = [...panel.children] as HTMLElement[];
  if (parts.length > MANY || [...panel.childNodes].some((node) => node.nodeType === 3 && node.nodeValue!.trim())) return [];
  if (getComputedStyle(panel).overflowY !== "visible") return [];
  const isPlain = parts.every((part) => {
    const { display, translate } = getComputedStyle(part);
    return part instanceof HTMLElement && !/^(inline|contents)$/.test(display) && (!translate || translate === "none");
  });
  return isPlain ? parts : [];
}

/** The margin below an element with what comes through from the ends of its content. Such a margin leaves both edges at one height. */
function marginBelow(element: HTMLElement): number {
  let [most, least] = [0, 0];
  for (let part: Element | undefined = element; part;) {
    const margin = parseFloat(getComputedStyle(part).marginBottom) || 0;
    most = Math.max(most, margin);
    least = Math.min(least, margin);
    const { bottom } = part.getBoundingClientRect();
    part = [...part.children].reverse().find((child) => {
      const { display, position, float } = getComputedStyle(child);
      return !/none|inline|contents/.test(display) && !/absolute|fixed/.test(position) && float === "none";
    });
    if (part && Math.abs(part.getBoundingClientRect().bottom - bottom) > 0.5) break;
  }
  return most + least;
}

export function room(root: () => HTMLElement, styles: Loan): Room {
  let height = 0;
  /** `zoom`: pixels of the element per pixel of the tabs. */
  let follow: { element: HTMLElement; zoom: number }[] = [];
  let cuts: { panel: HTMLElement; full: number; parts: HTMLElement[] }[] = [];
  /** `own`: height of the panel itself. The chosen one gets higher than that while something higher leaves. */
  let boxes: { panel: HTMLElement; full: number; own: number; isChosen: boolean }[] = [];
  const up = (way: number) => ({ translate: `0 ${way}px` });
  const pose = (value: number): ReturnType<Pose> => [
    ...cuts.flatMap(({ panel, full, parts }) => {
      const less = Math.max(0, full - value);
      return [[panel, up(-less)] as const, ...parts.map((part) => [part, up(less)] as const)];
    }),
    ...follow.map(({ element, zoom }) => [element, up((value - height) * zoom)] as const),
    // Apart from the transforms, which stay off the main thread.
    ...boxes.map(
      ({ panel, full, own, isChosen }) => [panel, { height: `${Math.max(0, own + (isChosen ? value - full : Math.min(0, value - full)))}px` }] as const,
    ),
  ];
  const value = springValue(0, { pose });
  /** The panels get their height for real, so everything around them stays right on its own. */
  const layBoxes = (chosen: RoomPanel, all: readonly RoomPanel[]): void => {
    const scale = scaleOf(root());
    const heightOf = (element: HTMLElement): number => element.getBoundingClientRect().height / scale;
    boxes = all.map((one) => ({ panel: one.element, full: one.full, own: heightOf(one.element), isChosen: one === chosen }));
    // Out of a panel with a height of its own no margin of the content comes through.
    const reach = marginBelow(chosen.element);
    for (const { panel, own } of boxes) {
      const isVisible = getComputedStyle(panel).overflowY === "visible";
      styles.lend(panel, {
        "box-sizing": "border-box",
        height: `${own}px`,
        "min-height": "0",
        "max-height": "none",
        ...(isVisible ? { "overflow-x": "visible", "overflow-y": "clip" } : {}),
      });
    }
    const { display, flexDirection } = getComputedStyle(chosen.element.parentElement!);
    // There its height would be the business of the row.
    if (/flex/.test(display) && flexDirection.startsWith("column")) styles.lend(chosen.element, { flex: "none" });
    styles.lend(chosen.element, { "margin-bottom": `${reach}px` });
  };
  return {
    get: value.get,
    get isMoving() {
      return value.isMoving;
    },
    pose,
    set: value.set,
    to: (target, options) => value.to(target, options),
    lay(panel, others, known) {
      const chosen = panel.element;
      height = panel.full;
      const all = [panel, ...others];
      cuts = [];
      follow = [];
      boxes = [];
      if (all.every(({ full }) => Math.abs(full - height) < 0.5)) return;
      const isReal = known || isPainted(getComputedStyle(chosen)) || isCentred(root(), chosen);
      const found = isReal ? undefined : below(chosen);
      if (!found) return layBoxes(panel, all);
      const zoom = zoomOf(root());
      follow = found.map((element) => ({ element, zoom: zoom / zoomOf(element) }));
      for (const { element, full } of all) {
        const parts = partsOf(element);
        if (!parts.length) continue;
        cuts.push({ panel: element, full, parts });
        // Its box goes up behind what is above it, the tabs: only its parts take a press.
        const { pointerEvents } = getComputedStyle(element);
        for (const part of parts) styles.lend(part, { translate: "0 0", "pointer-events": getComputedStyle(part).pointerEvents });
        styles.lend(element, {
          "overflow-x": "visible",
          "overflow-y": "clip",
          translate: "0 0",
          ...(pointerEvents === "none" ? {} : { "pointer-events": "none" }),
        });
      }
      for (const { element } of follow) styles.lend(element, { translate: "0 0" });
    },
    end() {
      value.stop();
      cuts = [];
      follow = [];
      boxes = [];
    },
  };
}
