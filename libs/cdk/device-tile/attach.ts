// A tile of a device that opens into its details: the tile itself takes the place, nothing is copied, so its switch, its focus and its
// words are the same ones before, on the way and after. Reads its parts by attribute:
//   [data-device-group]                      what an open tile lies over; `position: relative`
//     [data-device-tile]                     keeps its cell. `data-open` = open (written here, the first value by the server)
//       [data-device-face]                   the tile: fills its cell, and the group (or a part of it) while open
//         [data-device-level]                the fill, over the whole height of the face
//         [data-device-icon], [data-device-name], [data-device-power]
//         [data-device-status]               words that are larger when open: same shape, another font size
//         [data-device-panel]                the details, `display: none` while closed and not `data-closing`
//         [data-device-expand], [data-device-close]
// Written: `--device-tile-seen` on the panel (its opacity when it turns round), `data-open`, `data-closing`, `data-opened` (it was opened by hand: the details may move in), `--device-tile-top`.
import { clamp, holderOf, moveFocus, reducesMotion, reshaper, type Reshaper } from "../gestures/index.tsx";

export interface DeviceTileOptions {
  readonly isOpen?: boolean;
  /** Its work is done. The icon hops once when this becomes true. */
  readonly isFinished?: boolean;
  /** Escape. */
  onClose?: () => void;
}

export interface DeviceTileController {
  /** `keydown` anywhere in the tile. */
  key(event: KeyboardEvent): void;
  /** The options changed. */
  refresh(): void;
  destroy(): void;
}

const controllers = new WeakMap<HTMLElement, DeviceTileController>();
const rooms = new WeakMap<HTMLElement, Reshaper>();
/** The tile whose shape changes in a group. */
const movers = new WeakMap<HTMLElement, HTMLElement>();

const part = (root: HTMLElement, name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-device-${name}]`);
const parts = (root: HTMLElement, names: readonly string[]): HTMLElement[] => names.flatMap((name) => part(root, name) ?? []);

const roomOf = (group: HTMLElement): Reshaper => {
  let room = rooms.get(group);
  if (!room)
    rooms.set(
      group,
      (room = reshaper(group, () => {
        const root = movers.get(group)!;
        return {
          surfaces: parts(root, ["face"]),
          slides: parts(root, ["icon", "name", "power"]),
          scales: parts(root, ["level", "status"]),
          stays: parts(root, ["panel"]),
        };
      })),
    );
  return room;
};

export function attachDeviceTile(root: HTMLElement, options: DeviceTileOptions): DeviceTileController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const group = root.closest<HTMLElement>("[data-device-group]");
  let isOpen = root.hasAttribute("data-open");
  let isFinished = options.isFinished ?? false;
  let hop: Animation | undefined;

  const show = (next: boolean): void => {
    isOpen = next;
    if (!group) return;
    const room = roomOf(group);
    // Another tile is still on its way back: it is at home at once.
    if (movers.get(group) !== root) room.stop();
    const last = movers.get(group);
    if (last !== root) last?.removeAttribute("data-closing");
    movers.set(group, root);
    const held = holderOf(root.ownerDocument);
    const panel = part(root, "panel");
    const seen = panel?.offsetWidth ? getComputedStyle(panel).opacity : undefined;
    room.run(
      () => {
        if (seen) panel!.style.setProperty("--device-tile-seen", seen);
        if (next) {
          const top = root.offsetTop;
          root.toggleAttribute("data-open", true);
          root.toggleAttribute("data-opened", true);
          root.removeAttribute("data-closing");
          // Over its own row, as far as the group allows.
          const face = part(root, "face")!;
          face.style.setProperty("--device-tile-top", `${clamp(top, 0, Math.max(0, group.clientHeight - face.offsetHeight))}px`);
        } else {
          root.removeAttribute("data-open");
          root.toggleAttribute("data-closing", true);
        }
      },
      next
        ? { stiffness: 300, damping: 30 }
        : { stiffness: 380, damping: 37, onRest: () => (root.removeAttribute("data-closing"), panel?.style.removeProperty("--device-tile-seen")) },
    );
    // What was pressed is not there any more. The switch is, and keeps the focus.
    if (!held || held === root.ownerDocument.body || held === part(root, next ? "expand" : "close") || (!next && part(root, "panel")?.contains(held)))
      moveFocus(part(root, next ? "close" : "expand"));
  };

  const self: DeviceTileController = {
    key(event) {
      if (event.key !== "Escape" || !isOpen || event.defaultPrevented) return;
      event.preventDefault();
      options.onClose?.();
    },
    refresh() {
      const next = options.isOpen ?? false;
      if (next !== isOpen) show(next);
      const done = options.isFinished ?? false;
      if (done && !isFinished && !reducesMotion()) {
        hop?.cancel();
        hop = part(root, "icon")?.firstElementChild?.animate?.(
          [0, -5, 0, -2, 0].map((y) => ({ transform: `translateY(${y}px)` })),
          { duration: 520, easing: "ease-out" },
        );
      }
      isFinished = done;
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
