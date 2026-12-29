import { springValue } from "../gestures/index.tsx";
import { itemAt, itemsIn, rowsIn, type TvPlace } from "./shelf-parts.ts";

/** The picture that fills the shelves. It grows out of its place on a shelf and goes back there. */
export interface OpenedPicture {
  /** Whether it is open, or on its way there. */
  isOpen(): boolean;
  /** Opens the picture at a place, or sends it back there. */
  toggle(isOpen: boolean, place: TvPlace): void;
  /** Stops it where it is now. */
  stop(): void;
}

/** What the picture starts with, and whom it tells. */
interface OpenedPictureOptions {
  /** Whether the page came with an open picture. */
  isOpen: boolean;
  /** The place of the focused picture at first. */
  place: TvPlace;
  /** Called when it is back in its place. */
  onClosed?: (() => void) | undefined;
}

/** The place on the shelf in pixels of the shelves, before the picture was measured. */
const UNKNOWN_HOME = { x: 0, y: 0, width: 96, height: 56, radius: 8 };

/** Its own size all the time: it is scaled, and cut to its place on the shelf. */
export function createOpenedPicture(root: HTMLElement, options: OpenedPictureOptions): OpenedPicture {
  const full = root.querySelector<HTMLElement>("[data-tv-full]");
  let isOpen = options.isOpen;
  let home = UNKNOWN_HOME;
  let size = { width: 1, height: 1 };
  /** Reads where the picture on the shelf is, and how large the shelves are. */
  const measure = (place: TvPlace): void => {
    const item = itemAt(root, place);
    if (!item) return;
    const [box, frame] = [item.getBoundingClientRect(), root.getBoundingClientRect()];
    home = {
      x: box.left - frame.left,
      y: box.top - frame.top,
      width: box.width,
      height: box.height,
      radius: parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0,
    };
    size = { width: frame.width || 1, height: frame.height || 1 };
  };
  const grown = springValue(isOpen ? 1 : 0, {
    precision: 0.003,
    isTogether: true,
    pose(share) {
      if (!full) return [];
      const wide = mix(home.width, size.width, share);
      const high = mix(home.height, size.height, share);
      // As large as it has to be to fill that place, the rest is cut.
      const scale = Math.max(wide / size.width, high / size.height);
      const cutX = Math.max(0, (size.width - wide / scale) / 2);
      const cutY = Math.max(0, (size.height - high / scale) / 2);
      const x = mix(home.x, 0, share) - cutX * scale;
      const y = mix(home.y, 0, share) - cutY * scale;
      const radius = Math.max(0, mix(home.radius, 0, share)) / scale;
      return [
        [
          full,
          {
            transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(4)})`,
            clipPath: `inset(${cutY.toFixed(2)}px ${cutX.toFixed(2)}px round ${radius.toFixed(2)}px)`,
            visibility: share > 0.001 || isOpen ? "visible" : "hidden",
          },
        ],
      ];
    },
  });
  /** The picture is back: the one on the shelf is seen again. */
  const land = (): void => {
    if (isOpen) return;
    for (const row of rowsIn(root)) for (const item of itemsIn(row)) item.style.visibility = "";
    options.onClosed?.();
  };
  // A picture that was wide open from the start knows its place only now.
  if (isOpen) measure(options.place);

  const self: OpenedPicture = {
    isOpen: () => isOpen,
    toggle(next, place) {
      isOpen = next;
      // On its way back it already knows its place.
      if (!grown.isMoving) measure(place);
      const item = itemAt(root, place);
      if (next && item) item.style.visibility = "hidden";
      const spring = next ? { stiffness: 280, damping: 30 } : { stiffness: 360, damping: 36 };
      grown.to(next ? 1 : 0, { ...spring, onRest: land });
    },
    stop: () => grown.stop(),
  };
  return self;
}

/** A value between two others, 0 for the first and 1 for the second. */
const mix = (from: number, to: number, share: number): number => from + (to - from) * share;
