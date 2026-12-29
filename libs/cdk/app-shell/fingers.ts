import { attachDrag, type DragEnd } from "../gestures/drag.ts";
import type { Gesture } from "../gestures/touch.ts";
import { partOf, partSelector } from "./parts.ts";
import { rectIn, zoomOf } from "./places.ts";
import type { Scrub, Stage } from "./stage.ts";

/** The two panels a phone has at its sides. */
export type PanelName = "menu" | "aside";

/** What the fingers need to know of the shell. */
export interface FingerOptions {
  /** Whether a panel lies over the page at this width, instead of beside it. */
  isOver: (panel: PanelName) => boolean;
  /** The side of the screen a panel comes from. */
  sideOf: (panel: PanelName) => "left" | "right";
  /** Whether a panel is open at the moment. */
  isOpen: (panel: PanelName) => boolean;
  /** Opens or shuts a panel in the page, at once and without a way. */
  setOpen: (panel: PanelName, isOpen: boolean) => void;
}

/** One panel in the hand. */
interface Hold {
  /** Which of the two panels it is. */
  panel: PanelName;
  /** The way between open and shut. */
  way: Scrub;
  /** Whether the panel was open when the finger took it. */
  wasOpen: boolean;
  /** 1 when the panel gets more open towards the right, else -1. */
  towards: number;
  /** Pixels on the screen from shut to open. */
  length: number;
}

/** A finger this near to the edge of the screen pulls out a panel, in pixels. */
const RIM = 28;
/** Ways per second from which on a flick decides, not the place. */
const FLICK = 0.9;
/** How far a panel gives when it is pulled past its end, as a share of its width. */
const GIVE = 0.03;
/** The two panels in the order in which they are asked. */
const PANELS: readonly PanelName[] = ["menu", "aside"];

/** Lets a panel give a little past its end instead of stopping dead. */
const withGive = (open: number): number =>
  open > 1 ? 1 + GIVE * (1 - Math.exp(-(open - 1) * 2)) : Math.max(0, open);

/** Tells whether something between an element and the shell scrolls sideways itself. */
function scrollsSideways(element: Element, root: HTMLElement): boolean {
  /** Tells whether an element holds more than it shows. */
  const isWide = (node: Element): boolean => node.scrollWidth > node.clientWidth + 1 && scrolls(node);
  for (let node: Element | null = element; node && node !== root; node = node.parentElement)
    if (isWide(node)) return true;
  return false;
}

/** Tells whether a finger can scroll an element sideways. Asked once per press, and only of what is too wide. */
const scrolls = (node: Element): boolean => /auto|scroll/.test(getComputedStyle(node).overflowX);

/**
 * Lets fingers pull the panels of a phone out of the sides of the screen, and push them back. The whole shell follows the finger; let go,
 * it moves on with the speed of the finger.
 */
export function attachFingers(root: HTMLElement, stage: Stage, options: FingerOptions): Gesture {
  const { isOver, sideOf, isOpen, setOpen } = options;
  let aimed: PanelName | undefined;
  let hold: Hold | undefined;

  /** Finds the panel a press may move: the open one from everywhere, a shut one from its rim. */
  function panelAt(event: PointerEvent): PanelName | undefined {
    const over = PANELS.filter((panel) => partOf(root, panel) && isOver(panel));
    const open = over.find(isOpen);
    if (open) return open;
    const { left, right } = root.getBoundingClientRect();
    return over.find(
      (panel) => (sideOf(panel) === "left" ? event.clientX - left : right - event.clientX) < RIM,
    );
  }

  /** Accepts a press if there is a panel to move, and nothing that scrolls sideways itself. */
  function canStart(event: PointerEvent): boolean {
    const target = event.target as Element;
    if (event.pointerType === "mouse" || target.closest(partSelector("edge"))) return false;
    aimed = panelAt(event);
    return !!aimed && !scrollsSideways(target, root);
  }

  /** Accepts only the direction in which there is a way to go. */
  function canDrag(dx: number): boolean {
    if (!aimed) return false;
    const opens = dx > 0 === (sideOf(aimed) === "left");
    return opens !== isOpen(aimed);
  }

  /** Takes the panel into the hand. */
  function onStart(): void {
    const panel = aimed!;
    const wasOpen = isOpen(panel);
    stage.film.settle();
    const way = stage.scrub(() => setOpen(panel, !wasOpen));
    const length = rectIn(root, partOf(root, panel)!).width * zoomOf(root);
    hold = { panel, way, wasOpen, towards: sideOf(panel) === "left" ? 1 : -1, length: Math.max(1, length) };
  }

  /** Tells how far a panel is open when the finger has gone this far. */
  const openAt = ({ wasOpen, towards, length }: Hold, x: number): number =>
    (wasOpen ? 1 : 0) + (x * towards) / length;

  /** Puts the panel where the finger is. */
  function onMove({ x }: Pick<DragEnd, "x">): void {
    if (!hold) return;
    const open = withGive(openAt(hold, x));
    hold.way.to(hold.wasOpen ? 1 - open : open);
  }

  /** Lets the panel go to the side the finger meant. */
  function onEnd({ x, vx, isCancelled }: DragEnd): void {
    const last = hold;
    hold = undefined;
    if (!last) return;
    const speed = (vx * last.towards) / last.length;
    const byPlace = openAt(last, x) > 0.5;
    const byFlick = Math.abs(speed) > FLICK ? speed > 0 : byPlace;
    const goesOpen = isCancelled ? last.wasOpen : byFlick;
    if (goesOpen !== isOpen(last.panel)) setOpen(last.panel, goesOpen);
    last.way.release(last.wasOpen ? -speed : speed);
  }

  return attachDrag(root, { axis: "x", threshold: 7, canStart, canDrag, onStart, onMove, onEnd });
}
