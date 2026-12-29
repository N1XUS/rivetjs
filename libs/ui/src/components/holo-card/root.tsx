import { onCleanup } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { holoCardVariants } from "../../../styles/src/components/holo-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import type { HoloTracker } from "./holo-card-gyro.ts";
import { isHoloTouchTap, requestHoloOrientation } from "./holo-card-input.ts";

const SLOTS = holoCardVariants();

/** Props of the card, together with everything a `div` takes. */
export interface HoloCardRootProps extends PartProps<"div"> {
  /** The background of the card, as a CSS `background`. Sets `--holo-card-gradient`. */
  gradient?: string;
  /** The size of both textures, as a CSS `background-size`. Sets `--holo-card-pattern-size`. */
  patternSize?: string;
  /** Tilts and lights up under the pointer, and with the device after a tap. @default true */
  isInteractive?: boolean;
  /** Keeps the card flat and without light, as `isInteractive={false}` does. @default false */
  isDisabled?: boolean;
  /** How far the `Content` layers move against the tilt at the edge, in px. @default 10 */
  parallaxStrength?: number;
}

/** A card that tilts in space under the pointer, with a light that runs over its texture. */
export const HoloCardRoot = (props: HoloCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "gradient",
    "patternSize",
    "isInteractive",
    "isDisabled",
    "parallaxStrength",
    "style",
  ]);
  const isStatic = local.isInteractive === false || local.isDisabled === true;
  let tracker: HoloTracker | undefined;
  let hasAsked = false;
  let isGone = false;
  if (!isStatic)
    onCleanup(() => {
      isGone = true;
      tracker?.dispose();
    });

  /** Lets the device move the card, if the person allows it. The code for that is loaded only now. */
  const followDevice = async (card: HTMLElement): Promise<void> => {
    // First of all: iOS shows its question only while the tap is handled.
    const isGranted = await requestHoloOrientation();
    if (!isGranted || isGone) return;
    const { trackHoloOrientation } = await import("./holo-card-gyro.ts");
    if (isGone) return;
    /** Read at every reading of the sensor, because both props may change. */
    const isEnabled = () => local.isInteractive !== false && local.isDisabled !== true;
    tracker = trackHoloOrientation(card, writeLight, isEnabled);
  };

  const onPointerMove = isStatic
    ? undefined
    : (event: PointerEvent) => {
        if (tracker?.active()) return;
        const card = event.currentTarget as HTMLElement;
        const box = card.getBoundingClientRect();
        if (!box.width || !box.height) return;
        card.setAttribute("data-active", "true");
        writeLight(
          card,
          percentOf(event.clientX - box.left, box.width),
          percentOf(event.clientY - box.top, box.height),
          1,
        );
      };
  const onPointerLeave = isStatic
    ? undefined
    : (event: PointerEvent) => {
        if (tracker?.active()) return;
        const card = event.currentTarget as HTMLElement;
        card.removeAttribute("data-active");
        writeLight(card, 50, 50, 0);
      };
  const onPointerUp = isStatic
    ? undefined
    : (event: PointerEvent) => {
        if (hasAsked || !isHoloTouchTap(event)) return;
        hasAsked = true;
        // Without the sensor the card still follows the finger.
        followDevice(event.currentTarget as HTMLElement).catch(() => {});
      };

  const style = {
    ...(local.gradient ? { "--holo-card-gradient": local.gradient } : {}),
    ...(local.patternSize ? { "--holo-card-pattern-size": local.patternSize } : {}),
    ...(local.parallaxStrength == null ? {} : { "--holo-card-parallax": String(local.parallaxStrength) }),
    ...styleOf(local.style),
  };
  return (
    <div
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="holo-card"
      data-static={isStatic ? "true" : undefined}
      {...rest}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerUp={onPointerUp}
      style={style}
    >
      {local.children}
    </div>
  );
};

/** A place on the card in percent of its size, never outside of it. */
const percentOf = (distance: number, size: number): number =>
  Math.min(100, Math.max(0, (distance / size) * 100));

/** Shows the light at a point of the card. Styles make the tilt, the shine and the way back from it. */
function writeLight(card: HTMLElement, x: number, y: number, opacity: number): void {
  card.style.setProperty("--holo-card-pointer-x", String(x));
  card.style.setProperty("--holo-card-pointer-y", String(y));
  // From 37 to 63 and from 33 to 67 percent: the texture moves less than the pointer.
  card.style.setProperty("--holo-card-background-x", String(37 + (x / 100) * 26));
  card.style.setProperty("--holo-card-background-y", String(33 + (y / 100) * 34));
  card.style.setProperty("--holo-card-opacity", String(opacity));
}
