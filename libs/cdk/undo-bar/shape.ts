import { springValue } from "../gestures/index.tsx";

/** The springs that fold the row, and that open it again. */
const FOLD = { stiffness: 360, damping: 30 };
const UNFOLD = { stiffness: 320, damping: 28 };

/** The surface behind row and bar, on its way from one shape to the other. */
export interface UndoShape {
  /** Whether it is on its way now. */
  readonly isMoving: boolean;
  /** Reads the size of the row and of the bar. */
  measure: () => void;
  /** Goes to the shape of the bar or of the row, from how it looks now. */
  foldTo: (isBar: boolean) => void;
  /** Stops, and leaves nothing behind. */
  destroy: () => void;
}

/** Cuts `skin` to the row, to the bar, and to all shapes in between. `isBar`: the row is folded now. */
export function createShape(
  root: HTMLElement,
  skin: HTMLElement,
  pill: HTMLElement,
  isBar: () => boolean,
): UndoShape {
  let size = { width: 0, height: 0, pillWidth: 0, pillHeight: 0, radius: 0 };

  /** Cuts the surface: `q` is 0 for the row and 1 for the bar. */
  const clipAt = (q: number): string => {
    const { height, pillHeight, pillWidth, radius, width } = size;
    const side = (((width - pillWidth) / 2) * q).toFixed(2);
    const below = (Math.max(height, pillHeight) - height) * (1 - q) + Math.max(0, height - pillHeight) * q;
    const round = radius + (pillHeight / 2 - radius) * q;
    return `inset(0px ${side}px ${below.toFixed(2)}px ${side}px round ${round.toFixed(2)}px)`;
  };
  const fold = springValue(0, { precision: 0.01, pose: (q) => [[skin, { clipPath: clipAt(q) }]] });

  /** A bar stays in the middle when the page gets wider; pixels would not. */
  const restAsBar = (): void => {
    const below = Math.max(0, size.height - size.pillHeight);
    const side = `calc(50% - ${size.pillWidth / 2}px)`;
    skin.style.clipPath = `inset(0px ${side} ${below}px ${side} round ${size.pillHeight / 2}px)`;
  };
  /** At rest the row draws its surface without our help. */
  const restAsRow = (): void => {
    skin.style.height = "";
    skin.style.clipPath = "";
  };
  // Other words, or a part that came: the surface goes with the bar.
  const changes = new ResizeObserver(() => {
    if (!isBar()) return;
    const [pillWidth, pillHeight] = [pill.offsetWidth, pill.offsetHeight];
    if (pillWidth === size.pillWidth && pillHeight === size.pillHeight) return;
    // The root has the height of the bar now, so only the bar is read again.
    size.pillWidth = pillWidth;
    size.pillHeight = pillHeight;
    if (!fold.isMoving) restAsBar();
  });
  changes.observe(pill);

  const self: UndoShape = {
    get isMoving() {
      return fold.isMoving;
    },
    measure() {
      size = {
        width: root.offsetWidth,
        height: root.offsetHeight,
        pillWidth: pill.offsetWidth,
        pillHeight: pill.offsetHeight,
        radius: parseFloat(getComputedStyle(skin).borderTopLeftRadius) || 0,
      };
      skin.style.height = `${Math.max(size.height, size.pillHeight)}px`;
    },
    foldTo(isFolded) {
      if (isFolded) fold.to(1, { ...FOLD, onRest: restAsBar });
      else fold.to(0, { ...UNFOLD, onRest: restAsRow });
    },
    destroy() {
      changes.disconnect();
      fold.stop();
      restAsRow();
    },
  };
  return self;
}
