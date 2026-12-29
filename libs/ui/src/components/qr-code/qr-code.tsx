import { createId } from "@rivetjs/cdk/id";
import type { QrEcc, QrShape } from "@rivetjs/cdk/qr-code";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { QRCodeVariants } from "../../../styles/src/components/qr-code/index.ts";
import { qrCodeVariants } from "../../../styles/src/components/qr-code/index.ts";
import { readGiven } from "../../utils/given.ts";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";

import { qrViewOf } from "./qr-view.ts";
import type { QrView } from "./qr-view.ts";

const SLOTS = qrCodeVariants();

/**
 * Side of the icon plate as a share of the code. The one we take covers about 5 % of the area, the largest about 9 %: well below
 * the 30 % that level H can lose.
 */
const ICON = { least: 0.1, usual: 0.22, largest: 0.3 };
/** Empty modules around the code that ISO 18004 asks for. */
const QUIET_MARGIN = 4;

/** Props of a QR code: its text, how it looks and what stands in its middle. */
interface QRCodeRootProps
  extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "color">, Omit<QRCodeVariants, "size"> {
  /** Text to encode (URL, Wi-Fi string, …): numeric / alphanumeric / UTF-8 byte mode. A live prop / accessor updates the code. */
  value?: string | (() => string);
  /** Error correction level (minimum; raised while the data fits). @default "H" with an icon, else "M" */
  ecc?: QrEcc;
  /** Quiet zone in modules (ISO 18004). @default 4 */
  margin?: number;
  /** Side of the code: one of our sizes, or a number of pixels. @default "md" */
  size?: "sm" | "md" | "lg" | number;
  /** Centred content (lucide `Icon`, logo `img`, initials); same slot as children. */
  icon?: Content;
  /** Centred content, another way to write `icon`. */
  children?: Content;
  /** Icon plate side as a fraction of the symbol (0.1–0.3). @default 0.22 */
  iconSize?: number;
  /** Placeholder + skeleton sweep until the value is ready. Value or accessor. */
  isLoading?: boolean | (() => boolean);
  /** Decorative light sweep over the finished code. */
  shimmer?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
}

// Attributes of SVG that the types of JSX do not know.
const GRADIENT = { gradientUnits: "userSpaceOnUse", x1: "0", y1: "0" } as Record<string, string>;
const STOP_1 = { offset: "0", "stop-color": "currentColor" } as Record<string, string>;
const STOP_2 = { offset: "0.5", "stop-color": "currentColor" } as Record<string, string>;
const STOP_3 = { offset: "1", "stop-color": "currentColor" } as Record<string, string>;

/** A QR code for a text, drawn as SVG. A static one ships no script, a live one changes in place. */
const QRCodeRoot = (props: QRCodeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "color",
    "ecc",
    "icon",
    "iconSize",
    "isLoading",
    "margin",
    "shape",
    "shimmer",
    "size",
    "style",
    "value",
    "aria-label",
  ]);
  const hasIcon = local.icon !== undefined || local.children !== undefined;
  /** Whether the app still waits for the value. */
  const isLoading = (): boolean => readGiven(local.isLoading) === true;
  /** The text to encode, empty as long as there is none. */
  const text = (): string => readGiven(local.value) ?? "";
  /** Side of the icon plate as a share of the code, 0 without an icon. */
  const iconRatio = (): number =>
    hasIcon ? Math.min(Math.max(local.iconSize ?? ICON.usual, ICON.least), ICON.largest) : 0;
  /** The drawing for the props as they are now. */
  const view = (): QrView => {
    const value = text();
    return qrViewOf({
      text: value,
      isPlaceholder: isLoading() || value === "",
      shape: local.shape ?? "square",
      ecc: local.ecc ?? (hasIcon ? "H" : "M"),
      margin: Math.max(0, Math.round(local.margin ?? QUIET_MARGIN)),
      iconRatio: iconRatio(),
    });
  };
  /** Accessible name: the given one, else the text. Without either the code is hidden from screen readers. */
  const label = (): string | undefined =>
    (local["aria-label"] as string | undefined) ?? (text() || undefined);
  // Read once: only a color with a gradient has the element for it, with an id of its own.
  const gradient = hasGradient(local.color) ? createId() : undefined;
  // On the paths as attributes: a style must not contain `url()`. Our CSS colors them only without `data-gradient`.
  const paint = gradient ? `url(#${gradient})` : undefined;
  const style = sizedStyle(local.size, local.style);
  return (
    <div
      class={qrCodeVariants({
        color: local.color,
        shape: local.shape,
        shimmer: local.shimmer,
        size: typeof local.size === "number" ? undefined : local.size,
      }).base({ class: local.class })}
      data-slot="qr-code"
      data-gradient={gradient ? "" : undefined}
      data-loading={isLoading() ? "" : undefined}
      data-invalid={view().isInvalid ? "" : undefined}
      aria-busy={isLoading() ? "true" : undefined}
      role={label() === undefined ? undefined : "img"}
      aria-label={label()}
      aria-hidden={label() === undefined ? "true" : undefined}
      style={style as never}
      {...rest}
    >
      <svg class={SLOTS.svg()} viewBox={view().box} aria-hidden="true" focusable="false">
        {gradient ? (
          <defs>
            <linearGradient id={gradient} {...GRADIENT} x2={String(view().side)} y2={String(view().side)}>
              <stop {...STOP_1} style={{ color: "var(--qr-code-gradient-1)" }} />
              <stop {...STOP_2} style={{ color: "var(--qr-code-gradient-2)" }} />
              <stop {...STOP_3} style={{ color: "var(--qr-code-gradient-3)" }} />
            </linearGradient>
          </defs>
        ) : null}
        <path
          class={SLOTS.body()}
          d={view().body}
          fill={local.shape === "dots" ? undefined : paint}
          stroke={local.shape === "dots" ? paint : undefined}
        />
        <path class={SLOTS.eyes()} d={view().eyes} fill={paint} />
      </svg>
      {hasIcon ? (
        <span class={SLOTS.icon()} data-slot="qr-code-icon" style={{ "--qr-code-icon-size": view().icon }}>
          {local.icon ?? local.children}
        </span>
      ) : null}
    </div>
  );
};

/** Whether a color is one of the presets that run from one color to another. */
const hasGradient = (color: QRCodeRootProps["color"]): boolean => color === "brand" || color === "sunset";

/** The style of the app, with the size in it when that is a number of pixels. The app may override it. */
const sizedStyle = (size: QRCodeRootProps["size"], given: unknown): unknown =>
  typeof size === "number" ? { "--qr-code-size": `${size}px`, ...styleOf(given) } : given;

export { QRCodeRoot };
export type { QRCodeRootProps };
