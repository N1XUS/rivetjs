/** Pixels between two neighbors. */
export const GAP = 4;
/** Below this share a part takes its gap with it. */
const THIN = 0.05;
/** A picture stays so many pixels narrower than its part. */
const PHOTO_ROOM = 14;

/** What the page draws, in pixels. */
export interface SplitBillSizes {
  /** Radius of the corners of a part. @default 18 */
  radius?: number;
  /** Width of a picture at its largest. @default 44 */
  photo?: number;
}

/** Style that moves an element without a new layout. A `type`, because an interface does not fit where any style is taken. */
type MoveStyle = {
  /** Where it is and how large, as CSS writes it. */
  transform: string;
};

/** Style that takes an element out of sight, also for a finger. */
type SeenStyle = {
  /** Hidden while the person does not take part. */
  visibility: "visible" | "hidden";
};

/** Style that lets an element come and go softly. */
type FadeStyle = {
  /** How much of it is there, 0 to 1. */
  opacity: number;
};

/** The styles of everything on the bar. Each list has one place for each person. */
export interface SplitBillPose {
  /** Styles of a part: a frame as wide as the bar, pushed in so that it ends where the part ends. It cuts off what hangs out. */
  parts: (MoveStyle & SeenStyle)[];
  /** Styles of the color inside the frame, as wide as the bar too: it begins where the part begins. */
  fills: MoveStyle[];
  /** Styles of the picture in the middle of a part. */
  photos: MoveStyle[];
  /** Styles of the line before a part. The first one has none. */
  handles: (MoveStyle & SeenStyle & FadeStyle)[];
}

/**
 * Finds where everything stands for a set of shares. The server writes the same strings, so nothing moves when the browser takes over.
 *
 * `shares` need not add up to 1. `width` of the bar in pixels only decides how big the pictures are and when the corners of a narrow
 * part get narrow with it; everything else is in parts of the bar (`%`, `cqi`). Positions are counted from the left: mirror the whole
 * bar for a language that runs the other way.
 *
 * Transforms only, no `clip-path`: Safari would draw that one on the thread of the page, a frame behind the pictures and the lines.
 */
export function splitBillPose(
  shares: readonly number[],
  width: number,
  { radius = 18, photo = 44 }: SplitBillSizes = {},
): SplitBillPose {
  const sum = shares.reduce((all, share) => all + Math.max(0, share), 0) || 1;
  const real = shares.map((share) => Math.max(0, share) / sum);
  /** How much of its gap each part has, 0 to 1. */
  const near = real.map((share) => Math.min(1, share / THIN));
  const gaps = GAP * Math.max(0, near.reduce((all, share) => all + share, 0) - 1);
  const pose: SplitBillPose = { parts: [], fills: [], photos: [], handles: [] };
  // Where the part begins: a share of the bar, and pixels.
  let share = 0;
  let pixels = 0;
  /** The gaps of all parts before this one. */
  let before = 0;
  real.forEach((own, i) => {
    const endShare = share + own;
    const endPixels = pixels - own * gaps;
    const wide = own * (width - gaps);
    // Narrower than its two corners: drawn as wide as they are and squeezed.
    const isNarrow = wide < 2 * radius;
    const squeeze = isNarrow ? short(Math.max(0.001, wide / (2 * radius))) : "1";
    const colorStart = isNarrow ? `100% + ${short(-2 * radius)}px` : sumText(1 - own, own * gaps, "%");
    pose.parts.push({
      transform: `translateX(calc(${sumText(endShare - 1, endPixels, "%")})) scaleX(${squeeze})`,
      visibility: own > 0.0005 ? "visible" : "hidden",
    });
    pose.fills.push({ transform: `translateX(calc(${colorStart}))` });

    const middle = sumText((share + endShare) / 2, (pixels + endPixels) / 2, "cqi");
    const size = Math.min(1, Math.max(0, (wide - PHOTO_ROOM) / photo));
    pose.photos.push({ transform: `translate(calc(${middle} - 50%), -50%) scale(${short(size)})` });

    const there = Math.min(1, before) * near[i]!;
    pose.handles.push({
      transform: `translateX(calc(${sumText(share, pixels - GAP / 2, "cqi")} - 50%))`,
      opacity: Math.round(there * 1000) / 1000,
      visibility: there > 0.01 ? "visible" : "hidden",
    });

    before += near[i]!;
    share = endShare;
    pixels = endPixels + GAP * near[i]!;
  });
  return pose;
}

/** Writes a number with at most three digits after the point. */
const short = (value: number): string => String(Math.round(value * 1000) / 1000);

/** Writes a share of the bar and some pixels as one sum for `calc`. */
const sumText = (share: number, pixels: number, unit: string): string =>
  `${short(share * 100)}${unit} + ${short(pixels)}px`;
