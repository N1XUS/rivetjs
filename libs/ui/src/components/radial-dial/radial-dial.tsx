// RadialDial: a round dial that turns like a knob, with its number in the middle.
// Spec: docs/design/specs/2026-12-24-small-components-design.md.
// - Behaviour is `attachRadialDial` of `@rivetjs/cdk/radial-dial`; this file is markup, formats and who holds the value.
// - The slider itself is a native range input over the dial: name, keys, forms and screen readers come from the browser. It is always
//   left to right, because clockwise is more on every page.
// - The server draws the dial as it looks at rest. Every mark is an element, so a theme or a colour change needs no script.
import {
  attachRadialDial,
  dialAngle,
  dialDigits,
  dialIndex,
  dialMarks,
  dialStepsPerMark,
  dialValue,
  isNarrow,
  markLit,
  markNear,
  SWEEP,
} from "@rivetjs/cdk/radial-dial";
import type { DialRange, RadialDialController } from "@rivetjs/cdk/radial-dial";
import { useLocale } from "@rivetjs/cdk/i18n";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { radialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
import type { RadialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = radialDialVariants();

interface RadialDialRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange" | "color"> {
  /** What is being set: "Timer". */
  "aria-label"?: string;
  /** Id of a visible label. */
  "aria-labelledby"?: string;
  /** The value, an accessor or a two-way Signal. */
  value?: number | Signal<number> | (() => number);
  /** @default min */
  defaultValue?: number;
  /** With every step the pointer passes. */
  onChange?: (value: number) => void;
  /** The dial has stopped. */
  onChangeEnd?: (value: number) => void;
  /** @default 0 */
  min?: number;
  /** @default 60 */
  max?: number;
  /** The dial stops on these. @default 1 */
  step?: number;
  /** How many steps there are from one mark to the next. By default as many as it takes to have 75 marks or fewer. */
  stepsPerMark?: number;
  /** Every how many marks one is long and has a label. @default 10 */
  labelEvery?: number;
  /** The number in the middle. By default as many decimals as `step` has, small beside it. */
  formatValue?: (value: number) => string;
  /** The labels on the scale. By default without needless zeros. */
  formatLabel?: (value: number) => string;
  /** What a screen reader hears. By default the number and the unit. */
  valueText?: (value: number) => string;
  /** Below the number: "minutes". */
  unit?: string;
  /** Colour of the handle and the marks up to it, also as a function of the value. @default the accent colour */
  color?: string | ((value: number) => string);
  /** Name in a form. */
  name?: string;
  /** @default "md" */
  size?: RadialDialVariants["size"];
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  /** Turning `true` sends one wave around the marks: time is up. Say it in text too. */
  isDone?: boolean;
  /** In the middle, below the unit. */
  children?: Content;
  class?: string;
}

/** Radius of the labels, on a dial of 288. */
const LABELS = 99;

const RadialDialRoot = (props: RadialDialRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "aria-label",
    "aria-labelledby",
    "children",
    "class",
    "color",
    "defaultValue",
    "formatLabel",
    "formatValue",
    "isDisabled",
    "isDone",
    "isSilent",
    "labelEvery",
    "max",
    "min",
    "name",
    "onChange",
    "onChangeEnd",
    "size",
    "step",
    "stepsPerMark",
    "style",
    "unit",
    "value",
    "valueText",
  ]);
  const locale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const range = (): DialRange => ({ min: local.min ?? 0, max: local.max ?? 60, step: local.step ?? 1 });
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
  const color = (): string | undefined => {
    const given = local.color;
    return typeof given === "function" ? given(dialValue(dialIndex(value(), range()), range())) : given;
  };

  let dial: RadialDialController | undefined;
  const attach = (): RadialDialController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (dial ??= attachRadialDial(element, {
        get min() {
          return untrack(range).min;
        },
        get max() {
          return untrack(range).max;
        },
        get step() {
          return untrack(range).step;
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        formatValue: (at) => untrack(() => text(at)),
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
          dial?.show(untrack(value));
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
  const drawn = computed((): string => {
    const { min, max, step } = range();
    return [min, max, step, local.stepsPerMark, local.labelEvery, ...[min, max].flatMap((at) => [label(at), text(at), spoken(at)])].join();
  });
  let shape = untrack(drawn);
  clientEffect(
    () => {
      const next = drawn();
      if (shape !== next) attach()?.refresh();
      shape = next;
    },
    { when: "interaction" },
  );
  let wasDone = untrack(() => local.isDone);
  clientEffect(
    () => {
      const isDone = local.isDone;
      if (isDone && !wasDone) attach()?.wave();
      wasDone = isDone;
    },
    { when: "interaction" },
  );
  onCleanup(() => dial?.destroy());

  // From here on the controller writes the marks, the handle and the digits. They are rendered again for another range only.
  const face = (): Content => {
    drawn();
    return untrack(() => {
      const at = range();
      const index = dialIndex(value(), at);
      const pointer = dialAngle(index, at);
      const every = local.stepsPerMark ?? dialStepsPerMark(at);
      const marks = dialMarks(at, every, local.labelEvery);
      const gap = marks[1]?.angle ?? SWEEP;
      const now = text(dialValue(index, at));
      // As many places as the longer end needs.
      const widest = [text(at.min), text(at.max)].map((end) => dialDigits(end, at).whole).sort((a, b) => b.length - a.length)[0]!;
      const digits = dialDigits(now, at, widest.length);
      const offset = digits.whole.length - widest.length;
      const empty = digits.whole.reduce((sum, char, i) => sum + (char ? 0 : isNarrow(widest[i - offset] ?? "") ? 0.5 : 1), 0);
      return (
        <>
          <div aria-hidden="true" class={SLOTS.scale()} data-slot="radial-dial-scale">
            {marks.map((mark) => {
              const near = markNear(mark.angle, pointer);
              const lit = markLit(mark.angle, pointer, gap);
              return (
                <span
                  class={SLOTS.mark()}
                  data-at={mark.index}
                  data-dial-mark=""
                  data-size={mark.isMajor ? "major" : mark.isMiddle ? "middle" : undefined}
                  style={{
                    "--angle": `${+(mark.angle - SWEEP / 2).toFixed(3)}deg`,
                    ...(near < 0.005 ? {} : { "--near": near.toFixed(2) }),
                    ...(lit ? { "--lit": lit.toFixed(2) } : {}),
                  }}
                />
              );
            })}
            {marks
              .filter((mark) => mark.isMajor)
              .map((mark) => {
                const turn = ((mark.angle - SWEEP / 2) * Math.PI) / 180;
                return (
                  <span class={SLOTS.label()} style={{ "--x": (Math.sin(turn) * LABELS).toFixed(2), "--y": (-Math.cos(turn) * LABELS).toFixed(2) }}>
                    {label(mark.value)}
                  </span>
                );
              })}
          </div>
          <div aria-hidden="true" class={SLOTS.disc()} data-slot="radial-dial-disc">
            <div
              class={SLOTS.handle()}
              data-dial-knob=""
              data-slot="radial-dial-handle"
              style={{ transform: `rotate(${+(pointer - SWEEP / 2).toFixed(3)}deg)` }}
            />
          </div>
          <div aria-hidden="true" class={SLOTS.readout()} data-slot="radial-dial-readout">
            <span
              class={SLOTS.number()}
              data-dial-number=""
              data-slot="radial-dial-number"
              style={{ "--empty": String(empty), "--places": String(widest.length) }}
            >
              {digits.whole.map((char, i) => (
                <span class={SLOTS.place()} data-dial-place="" data-narrow={isNarrow(char || (widest[i - offset] ?? "")) ? "" : undefined}>
                  {char}
                </span>
              ))}
              {digits.small ? (
                <span class={SLOTS.small()} data-dial-small="">
                  {digits.small}
                </span>
              ) : null}
            </span>
          </div>
        </>
      );
    });
  };
  return (
    <div
      {...rest}
      ref={root}
      class={radialDialVariants({ size: local.size }).base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-radial-dial=""
      data-slot="radial-dial"
      style={{ ...(color() === undefined ? {} : { "--radial-dial-color": color() }), ...((local.style as object | undefined) ?? {}) }}
    >
      <div class={SLOTS.wheel()} data-dial-wheel="" data-slot="radial-dial-wheel" onPointerDown={(event) => attach()?.press(event)}>
        {face()}
        <div aria-hidden="true" class={SLOTS.middle()} data-dial-middle="" data-slot="radial-dial-middle" />
        <div class={SLOTS.below()} data-dial-middle="">
          {local.unit ? (
            <span aria-hidden="true" class={SLOTS.unit()} data-slot="radial-dial-unit">
              {local.unit}
            </span>
          ) : null}
          {local.children}
        </div>
        <input
          type="range"
          dir="ltr"
          aria-label={local["aria-label"]}
          aria-labelledby={local["aria-labelledby"]}
          aria-valuetext={untrack(() => spoken(dialValue(dialIndex(value(), range()), range())))}
          class={SLOTS.input()}
          data-slot="radial-dial-input"
          disabled={local.isDisabled}
          min={range().min}
          max={range().max}
          step={range().step}
          name={local.name}
          value={untrack(() => dialValue(dialIndex(value(), range()), range()))}
          onInput={(event) => attach()?.input(event)}
        />
      </div>
    </div>
  );
};

export { RadialDialRoot };
export type { RadialDialRootProps };
