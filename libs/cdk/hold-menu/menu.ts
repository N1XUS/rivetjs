// The held element leaves its place: a copy of it grows on top of the page, and the menu drops out of the copy. The copy hangs on
// the finger a little while the finger looks for an action, and flies back when the menu closes.
import { clamp, resist, springValue } from "../gestures/index.tsx";
import { attachHoldLayer, FLUID, play, settled, type HoldController, type HoldLook, type HoldMenuOptions, type HoldPoint } from "./layer.ts";

const MARGIN = 16;
const GAP = 12;
/** How much larger the longer side gets, and how many times at most. */
const GROWTH = 54;
const MOST = 1.6;

interface Place {
  x: number;
  y: number;
  scale: number;
}

/** A copy without ids: labels and links must keep pointing at the original. */
function copyOf(trigger: HTMLElement): HTMLElement {
  const copy = trigger.cloneNode(true) as HTMLElement;
  for (const element of [copy, ...copy.querySelectorAll<HTMLElement>("[id]")]) element.removeAttribute("id");
  copy.inert = true;
  Object.assign(copy.style, {
    width: `${trigger.offsetWidth}px`,
    height: `${trigger.offsetHeight}px`,
    margin: "0",
    opacity: "1",
    scale: "none",
    boxSizing: "border-box",
  });
  return copy;
}

/** Styles the copy would have inherited in its old place. */
const INHERITED = ["color", "direction", "font", "letterSpacing", "lineHeight", "textAlign"] as const;

function menuLook(trigger: HTMLElement): HoldLook {
  let lift: HTMLElement | undefined;
  let body: HTMLElement | undefined;
  let start: Place = { x: 0, y: 0, scale: 1 };
  let end: Place = start;
  /** Actions in the coordinates of the window, read once per opening. */
  let boxes: { item: HTMLElement; left: number; top: number; right: number; bottom: number }[] = [];
  /** The action the finger was on when the menu opened under it: not picked until the finger has been elsewhere. */
  let under: HTMLElement | undefined;

  const squeeze = springValue(1, { precision: 0.01, pose: (value) => [[trigger, { scale: String(value) }]] });
  const flight = springValue(0, {
    precision: 0.01,
    pose: (q) => {
      const mix = (key: keyof Place): number => start[key] + (end[key] - start[key]) * q;
      return body ? [[body, { transform: `translate3d(${mix("x")}px, ${mix("y")}px, 0) scale(${mix("scale")})` }]] : [];
    },
  });
  let hang: HoldPoint = { x: 0, y: 0 };
  const pull = springValue(0, { precision: 0.01, pose: (q) => (lift ? [[lift, { transform: `translate3d(${hang.x * q}px, ${hang.y * q}px, 0)` }]] : []) });

  const placeOf = (): Place => {
    const box = trigger.getBoundingClientRect();
    return { x: box.left, y: box.top, scale: box.width / Math.max(1, trigger.offsetWidth) };
  };
  const clear = (): void => {
    flight.stop();
    pull.stop();
    lift?.remove();
    lift = body = undefined;
    trigger.style.removeProperty("opacity");
  };
  const itemAt = ({ x, y }: HoldPoint): HTMLElement | undefined => boxes.find((box) => x >= box.left && x < box.right && y >= box.top && y < box.bottom)?.item;

  return {
    delay: 340,
    onPress: () => squeeze.to(0.94, { stiffness: 130, damping: 23 }),
    onRelease: () => squeeze.to(1, { onRest: () => trigger.style.removeProperty("scale") }),
    show({ layer, menu, items }, point) {
      clear();
      start = placeOf();
      const { offsetWidth: width, offsetHeight: height } = trigger;
      const vw = trigger.ownerDocument.documentElement.clientWidth;
      const vh = trigger.ownerDocument.defaultView!.innerHeight;
      Object.assign(menu.style, { position: "absolute", left: "0", top: "0", maxHeight: `${vh - 2 * MARGIN}px` });
      const { offsetWidth: menuWidth, offsetHeight: menuHeight } = menu;

      const scale = Math.max(
        0.2,
        Math.min(MOST, 1 + GROWTH / Math.max(width, height), (vw - 2 * MARGIN) / width, (vh - 2 * MARGIN - GAP - menuHeight) / height),
      );
      const w = width * scale;
      const h = height * scale;
      const centre = start.x + (width * start.scale) / 2;
      const x = clamp(centre - w / 2, MARGIN, vw - MARGIN - w);
      const top = Math.max(MARGIN, start.y + (height * start.scale - h) / 2);
      const drop = GAP + menuHeight;
      // Below, or above when only that has room. If neither has, everything moves up.
      const isAbove = top + h + drop > vh - MARGIN && Math.min(top, vh - MARGIN - h) - drop >= MARGIN;
      const y = isAbove ? Math.min(top, vh - MARGIN - h) : Math.max(MARGIN, Math.min(top, vh - MARGIN - h - drop));
      end = { x, y, scale };

      const middle = x + w / 2;
      const off = middle - vw / 2;
      const left = clamp(Math.abs(off) < 40 ? middle - menuWidth / 2 : off < 0 ? x : x + w - menuWidth, MARGIN, vw - MARGIN - menuWidth);
      const menuTop = isAbove ? y - drop : y + h + GAP;
      Object.assign(menu.style, {
        left: `${left}px`,
        top: `${menuTop}px`,
        transformOrigin: `${clamp(((middle - left) / menuWidth) * 100, 20, 80)}% ${isAbove ? 100 : 0}%`,
      });
      menu.dataset.side = isAbove ? "top" : "bottom";
      boxes = items.map((item) => {
        let itemTop = menuTop;
        for (let element: HTMLElement | null = item; element && element !== menu; element = element.offsetParent as HTMLElement | null)
          itemTop += element.offsetTop;
        return { item, left, right: left + menuWidth, top: itemTop, bottom: itemTop + item.offsetHeight };
      });
      under = itemAt(point);

      const look = getComputedStyle(trigger);
      lift = trigger.ownerDocument.createElement("div");
      lift.setAttribute("data-hold-lift", "");
      lift.setAttribute("aria-hidden", "true");
      Object.assign(lift.style, { position: "absolute", left: "0", top: "0", pointerEvents: "none" });
      body = trigger.ownerDocument.createElement("div");
      body.setAttribute("data-hold-body", "");
      Object.assign(body.style, { width: `${width}px`, height: `${height}px`, transformOrigin: "0 0", borderRadius: look.borderRadius });
      for (const name of INHERITED) body.style[name] = look[name];
      body.append(copyOf(trigger));
      lift.append(body);
      layer.insertBefore(lift, menu);
      flight.set(0);
      trigger.style.opacity = "0";
      // The menu starts small: its first style has to be seen before it opens.
      void menu.offsetWidth;
      flight.to(1, { stiffness: 300, damping: 24 });
    },
    move({ mark }, point, from) {
      hang = { x: resist(point.x - from.x, 14), y: resist(point.y - from.y, 10) };
      pull.set(1);
      const item = itemAt(point);
      if (item !== under) under = undefined;
      mark(item && item !== under && !item.matches(":disabled, [aria-disabled=true]") ? item : undefined);
    },
    letGo() {
      pull.to(0);
      return false;
    },
    hide({ layer }, _, done) {
      pull.to(0);
      squeeze.set(1);
      trigger.style.removeProperty("scale");
      // The page may have changed below: it flies to where the trigger is now.
      const velocity = flight.velocity();
      flight.stop();
      start = placeOf();
      flight.to(0, {
        velocity,
        stiffness: 340,
        damping: 34,
        onRest() {
          clear();
          void settled(layer).then(done);
        },
      });
    },
    async dismiss() {
      if (!lift) return;
      lift.style.transformOrigin = `${end.x + (trigger.offsetWidth * end.scale) / 2}px ${end.y + (trigger.offsetHeight * end.scale) / 2}px`;
      await play(
        lift,
        [
          { opacity: 1, scale: "1" },
          { opacity: 0, scale: "0.4" },
        ],
        260,
      );
      lift?.remove();
      lift = body = undefined;
    },
    comeBack() {
      clear();
      void trigger.animate(
        [
          { opacity: 0, scale: "0.8" },
          { opacity: 1, scale: "1" },
        ],
        { duration: 320, easing: FLUID },
      );
    },
    reset() {
      squeeze.stop();
      trigger.style.removeProperty("scale");
      clear();
    },
  };
}

export const attachHoldMenu = (trigger: HTMLElement, options: HoldMenuOptions = {}): HoldController => attachHoldLayer(trigger, options, menuLook(trigger));
