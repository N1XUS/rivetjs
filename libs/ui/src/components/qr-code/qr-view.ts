import type { QrEcc, QrMatrix, QrShape } from "@rivetjs/cdk/qr-code";
import { centerRect, encodeQr, excavate, placeholderQr, qrPaths } from "@rivetjs/cdk/qr-code";

/** How many drawings are kept: a page rarely switches between more codes. */
const KEPT = 32;
/** Modules per side of the smallest code, for the empty drawing of a text that is too long. */
const SMALLEST = 21;

/** What decides how a code looks. */
export interface QrRequest {
  /** The text to encode, such as a link. */
  text: string;
  /** Draws a pattern that no scanner reads, for a value that is not there yet. */
  isPlaceholder: boolean;
  /** Form of the modules: squares, dots or connected with round corners. */
  shape: QrShape;
  /** Least share of the code that may be covered or damaged. */
  ecc: QrEcc;
  /** Empty modules around the code, which scanners need. */
  margin: number;
  /** Side of the plate in the middle as a share of the code, 0 without an icon. */
  iconRatio: number;
}

/** A code, ready to be drawn. */
export interface QrView {
  /** Modules per side, without the empty margin. */
  readonly side: number;
  /** The `viewBox` of the drawing, with the margin. */
  readonly box: string;
  /** Path of all modules but the three eyes. */
  readonly body: string;
  /** Path of the three eyes in the corners. */
  readonly eyes: string;
  /** Side of the icon plate, in percent of the whole component. */
  readonly icon: string;
  /** Whether the text is too long for any code. */
  readonly isInvalid: boolean;
}

/** The latest drawings: several bindings read the same one on every change. */
const views = new Map<string, QrView>();

/** The drawing for a request. The same request gives the same object as long as it is among the latest. */
export function qrViewOf(request: QrRequest): QrView {
  const { text, isPlaceholder, shape, ecc, margin, iconRatio } = request;
  const key = [Number(isPlaceholder), shape, ecc, margin, iconRatio, text].join("|");
  const known = views.get(key);
  if (known) return known;
  const view = draw(request);
  if (views.size >= KEPT) views.delete(views.keys().next().value!);
  views.set(key, view);
  return view;
}

/** Encodes the text and draws its modules, without those under the icon. */
function draw({ text, isPlaceholder, shape, ecc, margin, iconRatio }: QrRequest): QrView {
  const code = isPlaceholder ? placeholderQr() : encode(text, ecc);
  if (!code) {
    return { side: SMALLEST, box: boxOf(SMALLEST, margin), body: "", eyes: "", icon: "0%", isInvalid: true };
  }
  const { size } = code;
  const plate = iconRatio > 0 ? centerRect(size, iconRatio) : undefined;
  // The placeholder keeps the modules under the icon, nobody reads it.
  const modules = plate && !isPlaceholder ? excavate(code, plate, { keepAlignment: false }) : code.modules;
  const { body, eyes } = qrPaths({ size, modules }, shape);
  return {
    side: size,
    box: boxOf(size, margin),
    body,
    eyes,
    icon: plate ? `${Math.round((plate.width / (size + 2 * margin)) * 10000) / 100}%` : "0%",
    isInvalid: false,
  };
}

/** Encodes a text, or gives nothing when it is too long for the largest code. */
function encode(text: string, ecc: QrEcc): QrMatrix | undefined {
  try {
    return encodeQr(text, { ecc });
  } catch {
    return undefined;
  }
}

/** The `viewBox` around a code with its margin on all four sides. */
const boxOf = (side: number, margin: number): string =>
  `${-margin} ${-margin} ${side + 2 * margin} ${side + 2 * margin}`;
