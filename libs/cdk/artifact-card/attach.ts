import { ownPart, moveFocus, holderOf, reshaper, type Reshaper } from "../gestures/index.tsx";
import { ariaHideOutside } from "../overlay/aria-hide-outside.ts";
import { preventScroll } from "../overlay/prevent-scroll.ts";
import { tabbables } from "../a11y/index.ts";

/** What the card needs from its owner, who keeps whether the page is open. */
export interface ArtifactCardOptions {
  /** CSS variables of the card itself, set where it lies: they go with it into the frame, like its font does. */
  carries?: readonly string[];
  /** Called when somebody pressed Escape on the page. */
  onClose?: () => void;
  /** Called when the page is a card again: its content can go. */
  onClosed?: () => void;
}
/** What `attachArtifactCard` returns, to open and close the page. */
export interface ArtifactCardController {
  /** Opens or closes the page. `isQuick`: without the way there, for a page that starts open. */
  set(isOpen: boolean, isQuick?: boolean): void;
  /** Whether the page is open, or on its way there. */
  readonly isOpen: boolean;
  /** Lets go of the page and of everything behind it, wherever the card is on its way. */
  destroy(): void;
}

const LAYER = "position:fixed;inset:0;z-index:100000;";
const INHERITED = [
  "font-family",
  "font-size",
  "line-height",
  "letter-spacing",
  "color",
  "direction",
] as const;
const PLACE = ["left", "top", "width", "height"] as const;

/** A parent that can take an element in without restarting what is in it. Not every browser has it. */
type MovingParent = HTMLElement & {
  /** Puts the node before another one, or at the end, with its focus, videos and scrolled lists. */
  moveBefore?: (node: Node, before: null) => void;
};

/**
 * Puts an element into another parent with everything it holds: the focus, a playing video, a scrolled list.
 * A browser that cannot do it keeps the focus at least.
 */
function move(element: HTMLElement, parent: MovingParent): void {
  if (parent.moveBefore && element.isConnected && parent.isConnected) return parent.moveBefore(element, null);
  const held = holderOf(element.ownerDocument) as HTMLElement | null;
  const isInside = element.contains(held);
  parent.append(element);
  if (isInside) moveFocus(held);
}

/**
 * Makes a card that becomes a page and goes back into its place. Both are one element all the way: while it
 * is a page it stands in the frame, out of whatever scrolls or cuts the card.
 */
export function attachArtifactCard(
  root: HTMLElement,
  options: ArtifactCardOptions = {},
): ArtifactCardController {
  const surface = ownPart(root, "[data-artifact]", "[data-artifact-surface]")!;
  /** The part of the card with this name, `null` when the app left it out. */
  const inside = (name: string): HTMLElement | null =>
    surface.querySelector<HTMLElement>(`[data-artifact-${name}]`);
  let isOpen = false;
  let frame: HTMLElement | undefined;
  /** The frame is a layer of ours over the window. */
  let isLayer = false;
  let shaper: Reshaper | undefined;
  let release: (() => void) | undefined;

  /** Says it to the stylesheet, where everything that fades is written. */
  const state = (name: "closed" | "open" | "closing"): void => {
    root.dataset.state = name;
    surface.dataset.state = name;
  };
  /** Takes font and colors along: out of its place the card would lose what it has from there. */
  const carry = (): void => {
    const style = getComputedStyle(root);
    for (const name of [...INHERITED, ...(options.carries ?? [])])
      surface.style.setProperty(name, style.getPropertyValue(name));
  };
  /** Finds the frame, or makes a layer over the window, and gets the move ready. */
  const enter = (): void => {
    carry();
    frame = root.closest<HTMLElement>("[data-artifact-frame]") ?? undefined;
    isLayer = !frame;
    if (!frame) {
      frame = root.ownerDocument.createElement("div");
      frame.dataset.artifactLayer = "";
      frame.style.cssText = LAYER;
      root.ownerDocument.body.append(frame);
    }
    shaper = reshaper(frame, () => {
      const body = inside("body");
      const openIcon = inside("open")?.firstElementChild as HTMLElement | undefined;
      return {
        surfaces: [surface],
        slides: [inside("head"), inside("actions"), openIcon].filter((part) => part != null),
        stays: body && !isOpen ? [body] : [],
      };
    });
  };
  /** Keeps everybody from getting behind the page. Returns what ends it. */
  const hold = (): (() => void) => {
    if (isLayer) {
      const show = ariaHideOutside([frame!]);
      const scroll = preventScroll();
      return () => {
        show();
        scroll();
      };
    }
    const others = [...frame!.children].filter(
      (element) => element !== surface && !(element as HTMLElement).inert,
    ) as HTMLElement[];
    for (const element of others) element.inert = true;
    return () => {
      for (const element of others) element.inert = false;
    };
  };
  /** Puts the card back into its place, after the last picture. */
  const leave = (): void => {
    for (const name of [...PLACE, ...INHERITED, ...(options.carries ?? [])])
      surface.style.removeProperty(name);
    move(surface, root);
    root.style.removeProperty("height");
    state("closed");
    if (isLayer) frame?.remove();
    frame = shaper = undefined;
    options.onClosed?.();
  };
  /** Asks to close on Escape, unless something in the page took the key. */
  const onKey = (event: KeyboardEvent): void => {
    if (event.key !== "Escape" || event.defaultPrevented || !isOpen) return;
    event.preventDefault();
    event.stopPropagation();
    options.onClose?.();
  };
  surface.addEventListener("keydown", onKey);

  /** Lets the card grow into the page and gives the page the focus. */
  const open = (isQuick: boolean): void => {
    if (!frame) enter();
    root.style.height = `${root.getBoundingClientRect().height}px`;
    shaper!.run(
      () => {
        for (const name of PLACE) surface.style.removeProperty(name);
        if (surface.parentElement !== frame) move(surface, frame!);
        state("open");
      },
      { stiffness: 260, damping: 29 },
    );
    if (isQuick) shaper!.stop();
    release = hold();
    moveFocus(inside("close") ?? tabbables(surface)[0]);
  };
  /** Lets the page shrink into its place. The focus goes back to the button that opened it. */
  const close = (isQuick: boolean): void => {
    const held = holderOf(root.ownerDocument);
    const hadFocus = !held || held === root.ownerDocument.body || surface.contains(held);
    release?.();
    release = undefined;
    const room = frame!.getBoundingClientRect();
    shaper!.run(
      () => {
        const home = root.getBoundingClientRect();
        surface.style.left = `${home.left - room.left - frame!.clientLeft}px`;
        surface.style.top = `${home.top - room.top - frame!.clientTop}px`;
        surface.style.width = `${home.width}px`;
        surface.style.height = `${home.height}px`;
        state("closing");
      },
      { stiffness: 380, damping: 38, onRest: leave },
    );
    if (isQuick && shaper) {
      shaper.stop();
      leave();
    }
    if (hadFocus) moveFocus(inside("open"));
  };

  const self: ArtifactCardController = {
    get isOpen() {
      return isOpen;
    },
    set(next, isQuick = false) {
      if (next === isOpen) return;
      isOpen = next;
      if (next) open(isQuick);
      else close(isQuick);
    },
    destroy() {
      surface.removeEventListener("keydown", onKey);
      release?.();
      shaper?.stop();
      if (isLayer) frame?.remove();
      if (surface.parentElement !== root) surface.remove();
    },
  };
  return self;
}
