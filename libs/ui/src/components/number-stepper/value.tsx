import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { NumberFieldStateContext } from "@rivetjs/cdk/number-field";
import { stopNumberRoll } from "@rivetjs/cdk/text-transition";
import { onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { NumberStepperContext, slotsOf } from "./context.ts";
import { editByInput, editByKey, editByPointer, endEditing, startEditing } from "./editing.ts";
import { createMovingText } from "./moving-text.ts";
import { displayedText, longestTexts } from "./texts.ts";
import type { NumberFormat } from "./texts.ts";

// @rivet-class-resolvers slotsOf

/** What a function child of the value can read. */
export interface NumberStepperValueRenderProps {
  /** The committed number (`null` when empty). */
  value: () => number | null;
  /** The displayed text (`format(value)` or the field's formatted text). */
  text: () => string;
}

/** Props of the number in the middle. All but these three go to its input. */
export interface NumberStepperValueProps extends Omit<InputPrimitiveProps, "children"> {
  /** Formats the displayed value (the input keeps the field's own formatting for editing). */
  format?: (value: number | null) => string;
  /** Custom display, or a function of the value accessors. */
  children?: Content | ((values: NumberStepperValueRenderProps) => Content);
  /** Classes of the wrapper (`span.number-stepper__value`); `class` goes to the input. */
  wrapperClass?: string;
}

/** The number: a real input for typing, under a display whose text moves with each step. */
export const NumberStepperValue = (props: NumberStepperValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format", "wrapperClass"]);
  const context = useContext(NumberStepperContext);
  const state = useContext(NumberFieldStateContext);
  const format: NumberFormat | undefined = local.format;
  /** The text of the committed value, not the one being typed. */
  const text = (): string => displayedText(state, format);
  /** The committed value, `null` for an empty field. */
  const value = (): number | null => (state ? state.value() : null);
  /** Our class for the input and the one of the app. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context).input()) as
      string | ((values: InputRenderProps) => string);
  const isLive = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]);
  const cls = isLive ? (values: InputRenderProps) => renderClass(classOf(), values) : classOf();
  const children = local.children;
  const isPlain = children == null;
  const display = createRef<HTMLSpanElement>();
  // Only the first text is bound, `moving` writes the later ones: a page from the server moves on from it.
  const first = signal(untrack(text));
  const moving = createMovingText({ state, isAnimated: !!context.isAnimated, value: untrack(value) });
  if (isPlain)
    clientEffect(
      () => {
        const next = text();
        const now = value();
        const node = display();
        if (node) untrack(() => moving.show(node, next, now));
      },
      { when: "interaction" },
    );
  onCleanup(() => {
    const node = untrack(display);
    if (node) stopNumberRoll(node);
  });
  /** Enter takes what was typed. */
  const pressKey = (event: KeyboardEvent) => {
    if (event.key === "Enter") moving.endEdit(event);
    editByKey(event);
  };
  /** So does leaving the input. */
  const leave = (event: FocusEvent) => {
    moving.endEdit(event);
    endEditing(event);
  };
  return (
    <span
      class={composeSlotClassName(slotsOf(context).value, local.wrapperClass)}
      data-empty={value() === null || Number.isNaN(value()) ? "true" : undefined}
      data-slot="number-stepper-value"
      onBeforeInputCapture={(e) => editByInput(e)}
      onCompositionStartCapture={(e) => startEditing(e)}
      onKeyDownCapture={pressKey}
      onPointerDownCapture={(e) => editByPointer(e)}
      onWheelCapture={(e) => endEditing(e)}
      onFocusOutCapture={leave}
    >
      <InputPrimitive data-slot="number-stepper-input" {...(rest as object)} class={cls as never} />
      {isPlain ? (
        <span
          ref={display}
          aria-hidden="true"
          class={slotsOf(context).display()}
          data-slot="number-stepper-display"
          id={state?.valueLabelId}
        >
          {untrack(first)}
        </span>
      ) : (
        <span
          aria-hidden="true"
          class={slotsOf(context).display()}
          data-slot="number-stepper-display"
          id={state?.valueLabelId}
        >
          {typeof children === "function" && !isSlot(children)
            ? (children as (values: NumberStepperValueRenderProps) => Content)({ value, text })
            : (children as Content)}
        </span>
      )}
      {state?.valueLabel && isPlain && !format ? (
        <span aria-hidden="true" class={slotsOf(context).sizer()} data-slot="number-stepper-sizer">
          {untrack(() => longestTexts(state)).map((widest) => (
            <span>{widest}</span>
          ))}
        </span>
      ) : null}
    </span>
  );
};
