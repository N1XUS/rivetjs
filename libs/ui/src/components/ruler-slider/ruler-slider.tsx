// RulerSlider: a ruler to flick under a needle, with a number geared to it.
// Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachRulerSlider` of `@rivetjs/cdk/ruler-slider`; this file is markup, formats and who holds the value.
// - The slider itself is a native range input over the ruler: name, keys, forms and screen readers come from the browser.
// - The server draws the marks around the value. Marks are two gradients, so a long ruler costs as much as a short one; only the
//   labels are elements.
import { attachRulerSlider, rulerIndex, rulerSpan, rulerValue } from "@rivetjs/cdk/ruler-slider";
import type { RulerRange, RulerSliderController } from "@rivetjs/cdk/ruler-slider";
import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { rulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
import type { RulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = rulerSliderVariants();

interface RulerSliderRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** What is being set: "Weight". */
  "aria-label"?: string;
  /** Id of a visible label. */
  "aria-labelledby"?: string;
  /** The value, an accessor or a two-way Signal. */
  value?: number | Signal<number> | (() => number);
  /** @default min */
  defaultValue?: number;
  /** With every mark that passes the needle. */
  onChange?: (value: number) => void;
  /** The ruler has stopped. */
  onChangeEnd?: (value: number) => void;
  /** @default 0 */
  min?: number;
  /** @default 100 */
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
  /** Beside the number: "kg". */
  unit?: string;
  /** The number above the ruler. @default true */
  showValue?: boolean;
  /** Name in a form. */
  name?: string;
  /** @default "md" */
  size?: RulerSliderVariants["size"];
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** Below the ruler. */
  children?: Content;
  class?: string;
}

/** Marks to each side of the value that the server draws: wider than any phone. */
const AROUND = 40;

const RulerSliderRoot = (props: RulerSliderRootProps): JSX.Element => {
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
    "max",
    "min",
    "name",
    "onChange",
    "onChangeEnd",
    "showValue",
    "size",
    "step",
    "unit",
    "value",
    "valueText",
  ]);
  const locale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const range = (): RulerRange => ({ min: local.min ?? 0, max: local.max ?? 100, step: local.step ?? 1 });
  const own = signal(untrack(() => local.defaultValue ?? range().min));
  const value = (): number => {
    const given = local.value;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  const label = (at: number): string => local.formatLabel?.(at) ?? at.toLocaleString(locale, { maximumFractionDigits: 10 });
  const text = (at: number): string => {
    if (local.formatValue) return local.formatValue(at);
    const decimals = String(range().step).split(".")[1]?.length ?? 0;
    return at.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };
  const spoken = (at: number): string => local.valueText?.(at) ?? (local.unit ? `${text(at)} ${local.unit}` : text(at));

  let ruler: RulerSliderController | undefined;
  const attach = (): RulerSliderController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (ruler ??= attachRulerSlider(element, {
        get min() {
          return untrack(range).min;
        },
        get max() {
          return untrack(range).max;
        },
        get step() {
          return untrack(range).step;
        },
        get labelEvery() {
          return untrack(() => local.labelEvery);
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        formatValue: (at) => untrack(() => text(at)),
        formatLabel: (at) => untrack(() => label(at)),
        valueText: (at) => untrack(() => spoken(at)),
        onChange(next) {
          const given = untrack(() => local.value);
          if (given === undefined) own.set(next);
          else if (typeof given === "function" && "set" in given) given.set(next);
          local.onChange?.(next);
        },
        onChangeEnd(next) {
          local.onChangeEnd?.(next);
          // Whoever holds the value may have refused it.
          ruler?.show(untrack(value));
        },
      }));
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
    return [min, max, step, local.labelEvery, ...[min, max].flatMap((at) => [label(at), text(at), spoken(at)])].join();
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

  // From here on the controller writes these parts.
  const first = untrack(() => {
    const at = range();
    const base = rulerIndex(value(), at);
    const span = rulerSpan(base - AROUND, base + AROUND, local.labelEvery ?? 5, at);
    return { at, base, span, value: rulerValue(base, at) };
  });
  const strip = (from: number, to: number) => ({
    "data-from": from,
    "data-to": to,
    style: { "--from": String(from - first.base), "--marks": String(to - from) },
  });
  return (
    <div
      {...rest}
      ref={root}
      class={rulerSliderVariants({ size: local.size }).base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-ruler-slider=""
      data-slot="ruler-slider"
    >
      {local.showValue === false ? null : (
        <div aria-hidden="true" class={SLOTS.value()} data-ruler-value="" data-slot="ruler-slider-value">
          <span class={SLOTS.number()} data-ruler-number="" data-slot="ruler-slider-number">
            {untrack(() => text(first.value))}
          </span>
          {local.unit ? (
            <span class={SLOTS.unit()} data-slot="ruler-slider-unit">
              {local.unit}
            </span>
          ) : null}
        </div>
      )}
      <div class={SLOTS.scale()} data-ruler-scale="" data-slot="ruler-slider-scale" onPointerDown={(event) => attach()?.press(event)}>
        <div aria-hidden="true" class={SLOTS.window()}>
          <div class={SLOTS.tape()} data-base={first.base} data-ruler-tape="" style={{ "--ruler-slider-label-every": String(local.labelEvery ?? 5) }}>
            <div class={SLOTS.minor()} data-ruler-minor="" {...strip(first.span.from, first.span.to)} />
            <div class={SLOTS.major()} data-ruler-major="" hidden={first.span.majorFrom < 0} {...strip(first.span.majorFrom, first.span.majorTo)} />
            {first.span.labels.map((mark) => (
              <span class={SLOTS.label()} data-ruler-label="" style={{ "--at": String(mark - first.base) }}>
                {untrack(() => label(rulerValue(mark, first.at)))}
              </span>
            ))}
          </div>
        </div>
        <div aria-hidden="true" class={SLOTS.needle()} data-slot="ruler-slider-needle" />
        <input
          type="range"
          aria-label={local["aria-label"]}
          aria-labelledby={local["aria-labelledby"]}
          aria-valuetext={untrack(() => spoken(first.value))}
          class={SLOTS.input()}
          data-slot="ruler-slider-input"
          disabled={local.isDisabled}
          min={range().min}
          max={range().max}
          step={range().step}
          name={local.name}
          value={first.value}
          onInput={(event) => attach()?.input(event)}
        />
      </div>
      {local.children}
    </div>
  );
};

export { RulerSliderRoot };
export type { RulerSliderRootProps };
