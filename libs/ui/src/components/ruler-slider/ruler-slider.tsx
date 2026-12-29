import { useLocale } from "@rivetjs/cdk/i18n";
import { attachRulerSlider, rulerIndex, rulerValue } from "@rivetjs/cdk/ruler-slider";
import type { RulerSliderController } from "@rivetjs/cdk/ruler-slider";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { rulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
import type { RulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { RulerSliderContext } from "./context.ts";
import type { RulerSliderContextValue } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { createFormats } from "./formats.ts";
import { RulerSliderScale } from "./scale.tsx";
import type { RulerSliderMark } from "./tape.tsx";
import { RulerSliderValue } from "./value.tsx";

/** What an app passes: the values, how they are written, and who holds the one that is chosen. */
export interface RulerSliderRootProps extends Omit<PartProps<"div">, "onChange"> {
  /** What is being set: "Weight". */
  "aria-label"?: string;
  /** Id of a visible label. */
  "aria-labelledby"?: string;
  /** The value, an accessor or a two-way Signal. */
  value?: number | Signal<number> | (() => number);
  /** Where the ruler starts when it holds the value itself. @default min */
  defaultValue?: number;
  /** Called with every mark that passes the needle. */
  onChange?: (value: number) => void;
  /** Called when the ruler has stopped. */
  onChangeEnd?: (value: number) => void;
  /** The value of the first mark. @default 0 */
  min?: number;
  /** The value the ruler ends at. @default 100 */
  max?: number;
  /** From one mark to the next. @default 1 */
  step?: number;
  /** Every how many marks one is long and has a label. @default 5 */
  labelEvery?: number;
  /** The number above the ruler. By default as many decimals as `step` has. */
  formatValue?: (value: number) => string;
  /** The labels on the ruler. By default without needless zeros. */
  formatLabel?: (value: number) => string;
  /** What a screen reader hears. By default the number and the unit. */
  valueText?: (value: number) => string;
  /** Stands beside the number: "kg". */
  unit?: string;
  /** The number above the ruler, in the layout without `children`. @default true */
  showValue?: boolean;
  /** Name of the value in a form. */
  name?: string;
  /** Height of the ruler and size of the number. @default "md" */
  size?: RulerSliderVariants["size"];
  /** Keeps people from moving the ruler, by finger and by key. */
  isDisabled?: boolean;
  /** Turns off the ticks a phone gives in the hand. */
  isSilent?: boolean;
  /** Places on the ruler: a goal, a range that is good. They are only seen, so say it in `valueText` if it matters. */
  marks?: readonly RulerSliderMark[];
  /**
   * The layout, from `RulerSlider.Value` and `RulerSlider.Scale` and what you put between them.
   *
   * @default the number above the ruler
   */
  children?: Content;
}

/** A ruler to flick under a needle, with a number geared to it. */
export const RulerSliderRoot = (props: RulerSliderRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "aria-label",
    "aria-labelledby",
    "children",
    "class",
    "defaultValue",
    "formatLabel",
    "formatValue",
    "isDisabled",
    "isSilent",
    "labelEvery",
    "marks",
    "max",
    "min",
    "name",
    "onChange",
    "onChangeEnd",
    "ref",
    "showValue",
    "size",
    "step",
    "unit",
    "value",
    "valueText",
  ]);
  const formats = createFormats(local, useLocale().locale);
  const { label, range, spoken, text } = formats;
  const root = createRef<HTMLDivElement>();
  const own = signal(untrack(() => local.defaultValue ?? range().min));
  /** The value the ruler has now: the one of the app, else ours. */
  const value = (): number => {
    const given = local.value;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  /** Stores a value where it is held, and tells the app. */
  const change = (next: number): void => {
    const given = untrack(() => local.value);
    if (given === undefined) own.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onChange?.(next);
  };
  /** The ruler has stopped. Whoever holds the value may have refused it: then the ruler goes back. */
  const finish = (next: number): void => {
    local.onChangeEnd?.(next);
    ruler?.show(untrack(value));
  };
  /** Takes the ruler to the mark nearest to a value, as a press on it does. */
  const set = (to: number): void => {
    const next = untrack(() => rulerValue(rulerIndex(to, range()), range()));
    if (untrack(() => local.isDisabled || next === value())) return;
    change(next);
    local.onChangeEnd?.(next);
  };

  let ruler: RulerSliderController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const attach = (): RulerSliderController | undefined =>
    untrack(() => {
      const element = root();
      if (!element?.querySelector("[data-ruler-scale]")) return undefined;
      const changes = { onChange: change, onChangeEnd: finish };
      return (ruler ??= attachRulerSlider(element, createControllerOptions(local, formats, changes)));
    });
  clientEffect(
    () => {
      const next = value();
      attach()?.show(next);
    },
    { when: "interaction" },
  );
  /** Everything that is drawn for the range. Another unit or language shows at its ends. */
  const drawn = (): string => {
    const { min, max, step } = range();
    const ends = [min, max].flatMap((at) => [label(at), text(at), spoken(at)]);
    return [min, max, step, local.labelEvery, ...ends].join();
  };
  let shape = untrack(drawn);
  clientEffect(
    () => {
      const next = drawn();
      if (shape !== next) attach()?.refresh();
      shape = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => ruler?.destroy());

  const context: RulerSliderContextValue = { attach, root: local, range, value, text, label, spoken, set };
  return (
    <div
      data-slot="ruler-slider"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={rulerSliderVariants({ size: local.size }).base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-ruler-slider=""
    >
      <Provider token={RulerSliderContext} value={context}>
        {local.children ?? (
          <>
            {local.showValue === false ? null : <RulerSliderValue />}
            <RulerSliderScale />
          </>
        )}
      </Provider>
    </div>
  );
};
