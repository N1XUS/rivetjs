import { useLocale } from "@rivetjs/cdk/i18n";
import { toneRgb, type LightTone } from "@rivetjs/cdk/light-tone";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Blinds, Lightbulb } from "lucide";

import { lightTileVariants } from "../../../styles/src/components/light-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { CellSliderRoot } from "../cell-slider/cell-slider.tsx";
import type { CellSliderRootProps } from "../cell-slider/cell-slider.tsx";

const SLOTS = lightTileVariants();

/** The words a tile says about its lamp, to write them in another language. */
interface LightTileLabels {
  /** What a lamp at 0 says. @default "Off" */
  off: string;
  /** What a blind at 0 says. @default "Closed" */
  closed: string;
  /** What a blind at 1 says. @default "Open" */
  open: string;
  /** What anything between says, from a value of 0 to 1. @default a percentage in the language of the page */
  level?: (value: number) => string;
  /** What a lamp says that did not answer. @default "No answer" */
  unanswered: string;
}

const LABELS: LightTileLabels = { off: "Off", closed: "Closed", open: "Open", unanswered: "No answer" };

/** Props of the tile that turns one lamp on, off and dims it. */
interface LightTileRootProps extends Omit<
  CellSliderRootProps,
  | "children"
  | "class"
  | "formatOptions"
  | "label"
  | "maxValue"
  | "minValue"
  | "tap"
  | "valueLabel"
  | "variant"
> {
  /** Name of the lamp on the tile, such as "Floor lamp". */
  label: Content;
  /** Drawn above the name, to tell lamps apart. @default a bulb, or a blind */
  icon?: Content;
  /** What it is. A blind has a cool fill and says "Open" and "Closed". @default "lamp" */
  kind?: "lamp" | "blind";
  /** The light the lamp gives: the tile is filled with it. */
  tone?: LightTone;
  /** A tile of its own, or a row of a list. @default "square" */
  shape?: CellSliderRootProps["shape"];
  /** Where a tap turns it on when nothing is known of before. @default 0.7, for a blind 1 */
  onValue?: number;
  /** The value stops on multiples of this. @default 0.01 */
  step?: number;
  /** How far an arrow key goes. @default 0.05 */
  keyStep?: number;
  /** Words of yours, for another language. The ones you leave out stay English. */
  labels?: Partial<LightTileLabels>;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * A lamp or a blind as a tile: a tap turns it on or off, a drag dims it. The app talks to the lamp, the tile
 * shows `value` and `asked`.
 */
const LightTileRoot = (props: LightTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "icon",
    "keyStep",
    "kind",
    "labels",
    "onValue",
    "shape",
    "step",
    "style",
    "tone",
  ]);
  const { locale } = useLocale();
  /** Whether it is a blind, which says other words and has a cool fill. */
  const isBlind = (): boolean => local.kind === "blind";
  // `asked` and `isUnanswered` stay in `rest`: a tile nobody gave them to is a slider without a device, and has no pale fill.
  /** Whether the lamp did not answer. */
  const isLost = (): boolean =>
    !!(typeof props.isUnanswered === "function" ? props.isUnanswered() : props.isUnanswered);
  /** Whether the lamp was asked for something and has not done it yet. */
  const isAsked = (): boolean =>
    (typeof props.asked === "function" ? props.asked() : props.asked) !== undefined;
  /** What the tile says about a value, on the tile and for screen readers. */
  const words = (value: number): string => {
    const labels = { ...LABELS, ...local.labels };
    if (isLost() && !isAsked()) return labels.unanswered;
    if (value <= 0) return isBlind() ? labels.closed : labels.off;
    if (value >= 1 && isBlind()) return labels.open;
    return (
      labels.level?.(value) ?? value.toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 })
    );
  };
  /**
   * The colors of the light for the stylesheet, which mixes them with the card: alone they are too strong
   * behind words.
   */
  const fill = (): Record<string, string> | undefined => {
    if (!local.tone) return undefined;
    const colors = toneRgb(local.tone).map((color) => `rgb(${color.map(Math.round).join(" ")})`);
    const [a, b = a, c = b] = colors;
    return { "--light-tile-a": a!, "--light-tile-b": b!, "--light-tile-c": c! };
  };
  return (
    <CellSliderRoot
      {...(rest as object)}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-kind={isBlind() ? "blind" : "lamp"}
      data-slot="light-tile"
      icon={local.icon ?? (isBlind() ? <Icon icon={Blinds} /> : <Icon icon={Lightbulb} />)}
      keyStep={local.keyStep ?? 0.05}
      maxValue={1}
      minValue={0}
      onValue={local.onValue ?? (isBlind() ? 1 : 0.7)}
      shape={local.shape ?? "square"}
      step={local.step ?? 0.01}
      style={{ ...fill(), ...((local.style as object | undefined) ?? {}) }}
      tap="toggle"
      valueLabel={words}
    />
  );
};

export { LightTileRoot };
export type { LightTileLabels, LightTileRootProps };
