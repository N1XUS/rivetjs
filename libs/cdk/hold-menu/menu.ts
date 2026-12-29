import { resist, springValue } from "../gestures/index.tsx";
import { isUsable } from "./actions.ts";
import { attachHoldLayer } from "./attach.ts";
import { liftCopy, type LiftedCopy } from "./lifted-copy.ts";
import { MARGIN, placeMenu, type Place } from "./menu-place.ts";
import { FLUID, play, settled } from "./motion.ts";
import type { HoldController, HoldLook, HoldMenuOptions, HoldPoint } from "./types.ts";

/** A held element leaves its place, larger, and a menu drops out of it. */
export const attachHoldMenu = (trigger: HTMLElement, options: HoldMenuOptions = {}): HoldController =>
  attachHoldLayer(trigger, options, menuLook(trigger));

/** The lifted copy disappears: its item is being removed. */
const GOING: Keyframe[] = [
  { opacity: 1, scale: "1" },
  { opacity: 0, scale: "0.4" },
];
/** The trigger appears again in its place: the app has kept it. */
const COMING_BACK: Keyframe[] = [
  { opacity: 0, scale: "0.8" },
  { opacity: 1, scale: "1" },
];

/** An action with its edges in the window. */
interface ActionBox {
  /** The element of the action. */
  item: HTMLElement;
  /** Left edge of the action, in pixels. */
  left: number;
  /** Top edge of the action, in pixels. */
  top: number;
  /** Right edge of the action, in pixels. */
  right: number;
  /** Bottom edge of the action, in pixels. */
  bottom: number;
}

/** Moves the menu: a copy of the element flies out, hangs on the finger a little, and flies back. */
function menuLook(trigger: HTMLElement): HoldLook {
  let lifted: LiftedCopy | undefined;
  let start: Place = { x: 0, y: 0, scale: 1 };
  let end: Place = start;
  /** Read once per opening, so that a move of the finger measures nothing. */
  let boxes: ActionBox[] = [];
  /** The action the finger was on when the menu opened under it: not picked until the finger has been elsewhere. */
  let under: HTMLElement | undefined;
  let hang: HoldPoint = { x: 0, y: 0 };

  /** How large the trigger is on the page while a finger rests on it. */
  const squeeze = springValue(1, { precision: 0.01, pose: (value) => [[trigger, { scale: String(value) }]] });
  /** The way of the copy: `0` at the trigger, `1` over the page. */
  const flight = springValue(0, {
    precision: 0.01,
    pose: (q) => {
      if (!lifted) return [];
      const x = start.x + (end.x - start.x) * q;
      const y = start.y + (end.y - start.y) * q;
      const scale = start.scale + (end.scale - start.scale) * q;
      return [[lifted.body, { transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` }]];
    },
  });
  /** How much the copy gives way to the finger, as a share of `hang`. */
  const pull = springValue(0, {
    precision: 0.01,
    pose: (q) =>
      lifted ? [[lifted.lift, { transform: `translate3d(${hang.x * q}px, ${hang.y * q}px, 0)` }]] : [],
  });

  /** Takes the copy off the page. */
  const drop = (): void => {
    lifted?.lift.remove();
    lifted = undefined;
  };
  /** Ends every movement of the copy, and shows the trigger again. */
  const clear = (): void => {
    flight.stop();
    pull.stop();
    drop();
    trigger.style.removeProperty("opacity");
  };
  /** Puts the menu where there is room for it, and notes where its actions are. */
  const place = (menu: HTMLElement, items: HTMLElement[]): void => {
    const page = trigger.ownerDocument;
    const { offsetWidth: width, offsetHeight: height } = trigger;
    const screenWidth = page.documentElement.clientWidth;
    const screenHeight = page.defaultView!.innerHeight;
    const maxHeight = `${screenHeight - 2 * MARGIN}px`;
    Object.assign(menu.style, { position: "absolute", left: "0", top: "0", maxHeight });
    const { offsetWidth: menuWidth, offsetHeight: menuHeight } = menu;
    const places = placeMenu({ start, width, height, menuWidth, menuHeight, screenWidth, screenHeight });
    end = places.end;
    Object.assign(menu.style, {
      left: `${places.left}px`,
      top: `${places.top}px`,
      transformOrigin: `${places.originX}% ${places.isAbove ? 100 : 0}%`,
    });
    menu.dataset.side = places.isAbove ? "top" : "bottom";
    boxes = items.map((item) => {
      const top = places.top + topIn(menu, item);
      const { left } = places;
      return { item, left, right: left + menuWidth, top, bottom: top + item.offsetHeight };
    });
  };

  const look: HoldLook = {
    delay: 340,
    onPress: () => squeeze.to(0.94, { stiffness: 130, damping: 23 }),
    onRelease: () => squeeze.to(1, { onRest: () => trigger.style.removeProperty("scale") }),
    show({ layer, menu, items }, point) {
      clear();
      start = placeOf(trigger);
      place(menu, items);
      under = itemAt(boxes, point);
      lifted = liftCopy(trigger, layer, menu);
      flight.set(0);
      trigger.style.opacity = "0";
      // The menu starts small: its first style has to be seen before it opens.
      void menu.offsetWidth;
      flight.to(1, { stiffness: 300, damping: 24 });
    },
    move({ mark }, point, from) {
      hang = { x: resist(point.x - from.x, 14), y: resist(point.y - from.y, 10) };
      pull.set(1);
      const item = itemAt(boxes, point);
      if (item !== under) under = undefined;
      mark(item && item !== under && isUsable(item) ? item : undefined);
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
      start = placeOf(trigger);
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
      if (!lifted) return;
      const { lift } = lifted;
      lift.style.transformOrigin = middleOf(end, trigger);
      await play(lift, GOING, 260);
      drop();
    },
    comeBack() {
      clear();
      void trigger.animate(COMING_BACK, { duration: 320, easing: FLUID });
    },
    reset() {
      squeeze.stop();
      trigger.style.removeProperty("scale");
      clear();
    },
  };
  return look;
}

/** Where the trigger is in the window, and how large it is seen. */
const placeOf = (trigger: HTMLElement): Place => {
  const box = trigger.getBoundingClientRect();
  return { x: box.left, y: box.top, scale: box.width / Math.max(1, trigger.offsetWidth) };
};

/** The middle of the lifted element as a `transform-origin`. */
const middleOf = ({ x, y, scale }: Place, { offsetWidth, offsetHeight }: HTMLElement): string =>
  `${x + (offsetWidth * scale) / 2}px ${y + (offsetHeight * scale) / 2}px`;

/** How far an action is below the top of the menu, through every box between them. */
const topIn = (menu: HTMLElement, item: HTMLElement): number => {
  let top = 0;
  let element: HTMLElement | null = item;
  while (element && element !== menu) {
    top += element.offsetTop;
    element = element.offsetParent as HTMLElement | null;
  }
  return top;
};

/** The action under a finger, if there is one. */
const itemAt = (boxes: ActionBox[], { x, y }: HoldPoint): HTMLElement | undefined =>
  boxes.find((box) => x >= box.left && x < box.right && y >= box.top && y < box.bottom)?.item;
