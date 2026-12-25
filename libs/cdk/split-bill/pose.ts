// Where everything stands for a set of shares. The server writes the same strings, so nothing moves when the browser takes over, and
// nothing has to be measured again when the bar gets wider.

/** Pixels between two neighbours. */
export const GAP = 4;
/** Below this share a part takes its gap with it. */
const THIN = 0.05;

/** What the page draws, in pixels. */
export interface SplitBillSizes {
  /** Corner of a part. @default 18 */
  radius?: number;
  /** Width of a picture. @default 44 */
  photo?: number;
}

export interface SplitBillPose {
  /** Styles of a part: a frame as wide as the bar, pushed in so that it ends where the part ends. It cuts off what hangs out. */
  parts: { transform: string; visibility: "visible" | "hidden" }[];
  /** Styles of the color inside the frame, as wide as the bar too: it begins where the part begins. */
  fills: { transform: string }[];
  /** Styles of the picture in the middle of a part. */
  photos: { transform: string }[];
  /** Styles of the line before a part. The first one has none. */
  handles: { transform: string; opacity: number; visibility: "visible" | "hidden" }[];
}

const short = (value: number): string => String(Math.round(value * 1000) / 1000);
const calc = (share: number, pixels: number, unit: string): string => `${short(share * 100)}${unit} + ${short(pixels)}px`;

/**
 * `shares` need not add up to 1. `width` of the bar in pixels only decides how big the pictures are and when the corners of a narrow
 * part get narrow with it; everything else is in parts of the bar (`%`, `cqi`). Positions are counted from the left: mirror the whole
 * bar for a language that runs the other way.
 *
 * Transforms only, no `clip-path`: Safari would draw that one on the thread of the page, a frame behind the pictures and the lines.
 */
export function splitBillPose(shares: readonly number[], width: number, { radius = 18, photo = 44 }: SplitBillSizes = {}): SplitBillPose {
  const sum = shares.reduce((all, share) => all + Math.max(0, share), 0) || 1;
  const real = shares.map((share) => Math.max(0, share) / sum);
  const near = real.map((share) => Math.min(1, share / THIN));
  const gaps = GAP * Math.max(0, near.reduce((all, share) => all + share, 0) - 1);
  const pose: SplitBillPose = { parts: [], fills: [], photos: [], handles: [] };
  let share = 0;
  let pixels = 0;
  let before = 0;
  real.forEach((own, i) => {
    const visibility = own > 0.0005 ? "visible" : "hidden";
    const endShare = share + own;
    const endPixels = pixels - own * gaps;
    const wide = own * (width - gaps);
    // Narrower than its two corners: drawn as wide as they are and squeezed.
    const isNarrow = wide < 2 * radius;
    const squeeze = isNarrow ? ` scaleX(${short(Math.max(0.001, wide / (2 * radius)))})` : " scaleX(1)";
    pose.parts.push({ transform: `translateX(calc(${calc(endShare - 1, endPixels, "%")}))${squeeze}`, visibility });
    pose.fills.push({ transform: `translateX(calc(${isNarrow ? `100% + ${short(-2 * radius)}px` : calc(1 - own, own * gaps, "%")}))` });
    const size = Math.min(1, Math.max(0, (wide - 14) / photo));
    pose.photos.push({ transform: `translate(calc(${calc((share + endShare) / 2, (pixels + endPixels) / 2, "cqi")} - 50%), -50%) scale(${short(size)})` });
    const there = Math.min(1, before) * near[i]!;
    pose.handles.push({
      transform: `translateX(calc(${calc(share, pixels - GAP / 2, "cqi")} - 50%))`,
      opacity: Math.round(there * 1000) / 1000,
      visibility: there > 0.01 ? "visible" : "hidden",
    });
    before += near[i]!;
    share = endShare;
    pixels = endPixels + GAP * near[i]!;
  });
  return pose;
}
