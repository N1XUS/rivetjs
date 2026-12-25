// LightTile: a lamp or a blind as a tile that is its own dimmer. Spec: docs/design/specs/2026-12-24-home-components-design.md.
// - A preset of `CellSlider`: `tap="toggle"`, a pale fill for what was asked, square unless you say otherwise. Here are only the words and
//   the colors of the light. There is no pointer code and no second slider.
// - It never talks to a lamp. `value` is what is true, `asked` what was asked and is not true yet, `isUnanswered` that nothing came back.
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

/** Every word of the tile. */
interface LightTileLabels {
  /** A lamp at 0. */
  off: string;
  /** A blind at 0, and at 1. */
  closed: string;
  open: string;
  /** Anything between. By default a percentage in the language of the page. */
  level?: (value: number) => string;
  unanswered: string;
}

const LABELS: LightTileLabels = { off: "Off", closed: "Closed", open: "Open", unanswered: "No answer" };

interface LightTileRootProps extends Omit<
  CellSliderRootProps,
  "children" | "class" | "formatOptions" | "label" | "maxValue" | "minValue" | "tap" | "valueLabel" | "variant"
> {
  /** Name of the lamp: "Floor lamp". */
  label: Content;
  /** @default a bulb, or a blind */
  icon?: Content;
  /** What it is. A blind has a cool fill and says "Open" and "Closed". @default "lamp" */
  kind?: "lamp" | "blind";
  /** The light the lamp gives: the tile is filled with it. */
  tone?: LightTone;
  /** @default "square" */
  shape?: CellSliderRootProps["shape"];
  /** Where a tap turns it on when nothing is known of before. @default 0.7, for a blind 1 */
  onValue?: number;
  /** @default 0.01 */
  step?: number;
  /** How far an arrow key goes. @default 0.05 */
  keyStep?: number;
  /** Words in another language. */
  labels?: Partial<LightTileLabels>;
  class?: string;
}

const LightTileRoot = (props: LightTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "icon", "keyStep", "kind", "labels", "onValue", "shape", "step", "style", "tone"]);
  const { locale } = useLocale();
  const isBlind = (): boolean => local.kind === "blind";
  // `asked` and `isUnanswered` stay in `rest`: a tile nobody gave them to is a slider without a device, and has no pale fill.
  const isLost = (): boolean => !!(typeof props.isUnanswered === "function" ? props.isUnanswered() : props.isUnanswered);
  const isAsked = (): boolean => (typeof props.asked === "function" ? props.asked() : props.asked) !== undefined;
  const words = (value: number): string => {
    const labels = { ...LABELS, ...local.labels };
    if (isLost() && !isAsked()) return labels.unanswered;
    if (value <= 0) return isBlind() ? labels.closed : labels.off;
    if (value >= 1 && isBlind()) return labels.open;
    return labels.level?.(value) ?? value.toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
  };
  /** The light itself is too strong behind words: the stylesheet mixes it with the card. */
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
