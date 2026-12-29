// A tile of a device that opens into its details. The tile itself takes the place and nothing is copied, so its switch, its focus and its
// words are the same ones before, on the way and after. Parts it looks for, what it writes: CLAUDE.md.
import {
  clamp,
  holderOf,
  moveFocus,
  ownPart,
  ownParts,
  reducesMotion,
  reshaper,
  type Reshaper,
} from "../gestures/index.tsx";

/** What the tile asks its component for. */
export interface DeviceTileOptions {
  /** Whether the app wants to see the details. */
  readonly isOpen?: boolean;
  /** Its work is done. The icon hops once when this becomes true. */
  readonly isFinished?: boolean;
  /** Called by Escape in an open tile. */
  onClose?: () => void;
}

/** What a component does with its tile. */
export interface DeviceTileController {
  /** Takes a `keydown` anywhere in the tile. */
  key(event: KeyboardEvent): void;
  /** Reads the options again, because they changed. */
  refresh(): void;
  /** Stops what moves and lets go of the tile. */
  destroy(): void;
}

const controllers = new WeakMap<HTMLElement, DeviceTileController>();
/** What changes the shape of the tiles in a group. */
const rooms = new WeakMap<HTMLElement, Reshaper>();
/** The tile whose shape changes in a group. */
const movers = new WeakMap<HTMLElement, HTMLElement>();

/** Lets a tile grow over its group and go back to its cell. All parts but the face may be missing, or come later. */
export function attachDeviceTile(root: HTMLElement, options: DeviceTileOptions): DeviceTileController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const group = root.closest<HTMLElement>("[data-device-group]");
  let isOpen = root.hasAttribute("data-open");
  let isFinished = options.isFinished ?? false;
  let hop: Animation | undefined;

  const self: DeviceTileController = {
    key(event) {
      if (event.key !== "Escape" || !isOpen || event.defaultPrevented) return;
      event.preventDefault();
      options.onClose?.();
    },
    refresh() {
      const next = options.isOpen ?? false;
      if (next !== isOpen) {
        isOpen = next;
        if (group) reshape(group, root, next);
      }
      const isDone = options.isFinished ?? false;
      if (isDone && !isFinished && !reducesMotion()) {
        hop?.cancel();
        hop = hopIcon(root);
      }
      isFinished = isDone;
    },
    destroy() {
      hop?.cancel();
      if (group && movers.get(group) === root) {
        rooms.get(group)?.stop();
        movers.delete(group);
      }
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}

/** Opens a tile over its group, or sends it back to its cell, from wherever it is on the way. */
const reshape = (group: HTMLElement, root: HTMLElement, isOpen: boolean): void => {
  const room = roomOf(group);
  takeTurn(group, root, room);
  const held = holderOf(root.ownerDocument);
  const panel = part(root, "panel");
  // How much of the details is seen, for a tile that turns round on its way.
  const seen = panel?.offsetWidth ? getComputedStyle(panel).opacity : undefined;
  /** Writes the new layout, which `room` moves to. */
  const change = (): void => {
    if (seen) panel!.style.setProperty("--device-tile-seen", seen);
    if (isOpen) layOver(group, root);
    else layBack(root);
  };
  /** Forgets the way back once the tile is in its cell. */
  const land = (): void => {
    root.removeAttribute("data-closing");
    panel?.style.removeProperty("--device-tile-seen");
  };
  room.run(change, isOpen ? { stiffness: 300, damping: 30 } : { stiffness: 380, damping: 37, onRest: land });
  keepFocus(root, isOpen, held);
};

/** Makes this tile the one that moves. Another one that is still on its way back is at home at once. */
const takeTurn = (group: HTMLElement, root: HTMLElement, room: Reshaper): void => {
  const last = movers.get(group);
  if (last !== root) {
    room.stop();
    last?.removeAttribute("data-closing");
    if (last) part(last, "panel")?.style.removeProperty("--device-tile-seen");
  }
  movers.set(group, root);
};

/** The layout of an open tile: over its own row, as far as the group allows. */
const layOver = (group: HTMLElement, root: HTMLElement): void => {
  const top = root.offsetTop;
  root.toggleAttribute("data-open", true);
  root.toggleAttribute("data-opened", true);
  root.removeAttribute("data-closing");
  const face = part(root, "face")!;
  const lowest = Math.max(0, group.clientHeight - face.offsetHeight);
  face.style.setProperty("--device-tile-top", `${clamp(top, 0, lowest)}px`);
};

/** The layout of a tile in its cell, with details that still fade. */
const layBack = (root: HTMLElement): void => {
  root.removeAttribute("data-open");
  root.toggleAttribute("data-closing", true);
};

/** Moves the focus when what was pressed is not there any more. The switch is, and keeps it. */
const keepFocus = (root: HTMLElement, isOpen: boolean, held: HTMLElement | null): void => {
  const isNowhere = !held || held === root.ownerDocument.body;
  const wasOnPressed = held === part(root, isOpen ? "expand" : "close");
  const wasInDetails = !isOpen && !!held && !!part(root, "panel")?.contains(held);
  if (!isNowhere && !wasOnPressed && !wasInDetails) return;
  moveFocus(part(root, isOpen ? "close" : "expand") ?? part(root, "power"));
};

/** The icon hops twice, the second time lower. */
const hopIcon = (root: HTMLElement): Animation | undefined =>
  part(root, "icon-face")?.animate?.(
    [0, -5, 0, -2, 0].map((y) => ({ transform: `translateY(${y}px)` })),
    { duration: 520, easing: "ease-out" },
  );

/** A part of this tile, not of one inside it. */
const part = (root: HTMLElement, name: string): HTMLElement | null =>
  ownPart(root, "[data-device-tile]", `[data-device-${name}]`);

/** Those parts of a tile that are there. */
const parts = (root: HTMLElement, names: readonly string[]): HTMLElement[] =>
  names.flatMap((name) => part(root, name) ?? []);

/** What changes the shape of the tiles in a group, made for the first of them. */
const roomOf = (group: HTMLElement): Reshaper => {
  const existing = rooms.get(group);
  if (existing) return existing;
  const room = reshaper(group, () => {
    const root = movers.get(group)!;
    return {
      surfaces: parts(root, ["face"]),
      slides: [
        ...parts(root, ["icon", "name", "power"]),
        ...ownParts(root, "[data-device-tile]", "[data-device-extra]"),
      ],
      scales: parts(root, ["level", "status"]),
      stays: parts(root, ["panel"]),
    };
  });
  rooms.set(group, room);
  return room;
};
