// Rivet addition (no HeroUI v3.2.6 counterpart): a compact pill stepper with an animated value. Feature set inspired by commercial UI kits'
//  public docs (NumberStepper: `size` sm / md / lg, `formatOptions` + every NumberField prop; parts `.Group`, `.Value`
// (`format`, render-function children), `.DecrementButton`, `.IncrementButton`); independent implementation, Rivet-authored
// styles on HeroUI tokens.
// - Root = cdk `NumberField` (value / defaultValue / two-way Signal / onChange, minValue / maxValue / step, formatOptions, locale,
//   isDisabled / isReadOnly / isRequired / validate, Label / Description / FieldError, hidden form input, keyboard + wheel).
//   Context `rv-ui-number-stepper` `{ inStepper, size }`.
// - Group = cdk `Group`; buttons = cdk `Button` with `slot="decrement"` / `"increment"` (the NumberField disables them at the
//   bounds; default icons lucide `Minus` / `Plus`; any children replace them).
// - Value = the real cdk `Input` (typing, arrows, Home / End, a11y) under an `aria-hidden` display. The input text is transparent
//   and the display shows the committed value, one text that `rollNumber` rolls on a step or a change from outside, also while the
//   input is focused (a stepper press focuses it, React Aria). While the user edits the text (`data-editing` on the wrapper: typing /
//   IME / caret placement; cleared by a step, Enter or blur) the raw input shows, and what was typed is not rolled in.
//   `format(value)` replaces the displayed text; a function child renders the display itself (gets `{ value, text }`).
// - Motion (docs/design/specs/2026-12-24-numbers-design.md): the hold of the cdk field with a slower rhythm (small numbers, one at a
//   time), the number above the finger; `isAnimated={false}` leaves it out.
// - `valueLabel(value)`: words for a value ("Off"). The pill is as wide as the longest text of the range, so nothing moves.
// - `isCollapsible`: at the lowest value the stepper is its plus button alone. The parts keep their places; only transforms move.
// - Rivet addition (identity spec §4.2): no children = Group(DecrementButton, Value, IncrementButton), the compound form.
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import type { PressEvent } from "@rivetjs/cdk/interactions/press";
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { committedValue, decimalSign, formatNumber, formattedValue, maxValue, minValue, valueAfterSteps, valueWords } from "@rivetjs/cdk/number";
import { holdNumber, canRoll, isInView, NumberField as NumberFieldPrimitive, NumberFieldStateContext, nudgeNumber } from "@rivetjs/cdk/number-field";
import type { NumberFieldMotion, NumberFieldState, NumberFieldProps as NumberFieldPrimitiveProps, NumberFieldRenderProps } from "@rivetjs/cdk/number-field";
import { Icon } from "@rivetjs/kit/icon";
import { rollNumber, stopNumberRoll } from "@rivetjs/cdk/text-transition";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { Minus, Plus, Trash2 } from "lucide";

import type { NumberStepperVariants } from "../../../styles/src/components/number-stepper/index.ts";
import { numberStepperVariants } from "../../../styles/src/components/number-stepper/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

/* -------------------------------------------------------------------------------------------------
 * NumberStepper Context
 * -----------------------------------------------------------------------------------------------*/
interface NumberStepperContext {
  /** Set inside a NumberStepper. */
  inStepper?: true;
  size?: NumberStepperVariants["size"];
  isAnimated?: boolean;
  isCollapsible?: boolean;
}

const NumberStepperContext = createContext<NumberStepperContext>({});

type Slots = ReturnType<typeof numberStepperVariants>;

/** Module-level memo per `size` (tv slot functions are pure). */
const SLOTS: Record<string, Slots> = {};
const slotsFor = (size: NumberStepperVariants["size"]): Slots => (SLOTS[String(size)] ??= numberStepperVariants({ size }));
const slotsOf = (context: NumberStepperContext): Slots => slotsFor(context.size);

/* -------------------------------------------------------------------------------------------------
 * NumberStepper Root
 * -----------------------------------------------------------------------------------------------*/
interface NumberStepperRootProps extends Omit<NumberFieldPrimitiveProps, "motion">, NumberStepperVariants {
  /**
   * Digits roll on a step, and a held button counts on with the number above the finger. `false`: React Aria's plain steps. Read once
   * at mount.
   * @default true
   */
  isAnimated?: boolean;
  /**
   * For things that are not there at zero, such as goods in a cart: at `minValue` (`0` unless given) only the plus button is left, one
   * step above it minus shows a bin. A held minus stops before it takes the thing away. Read once at mount.
   * @default false
   */
  isCollapsible?: boolean;
}

/** Small numbers, one at a time. */
const restOf = (n: number): number => Math.max(90, 210 - n * 14);
const displayOf = (within: Element | null | undefined): HTMLElement | null | undefined =>
  within?.querySelector<HTMLElement>("[data-slot=number-stepper-display]");

const motionOf = (stopBefore: () => number | undefined): NumberFieldMotion => ({
  hold: (press, button, number) => {
    const root = button.closest("[data-slot=number-stepper]");
    return holdNumber(press, button, {
      ...number,
      class: "value-bubble value-bubble--lifted",
      turn: () => number.step(1, number.direction < 0 ? stopBefore() : undefined),
      rest: restOf,
      // Digits that change this fast are written, not rolled.
      onCount: (isCounting) => root?.toggleAttribute("data-counting", isCounting),
    });
  },
  refuse(input, direction) {
    const display = displayOf(input.parentElement);
    if (display) nudgeNumber(display, direction);
  },
});
const MOTION = motionOf(() => undefined);

const NumberStepperRoot = (props: NumberStepperRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "isCollapsible", "size"]);
  portalTheme();
  const isAnimated = local.isAnimated !== false;
  const isCollapsible = local.isCollapsible === true;
  const lowest = (): number => {
    const given = rest.minValue as number | (() => number | undefined) | undefined;
    return (typeof given === "function" ? given() : given) ?? 0;
  };
  const motion = !isAnimated ? undefined : isCollapsible ? motionOf(() => untrack(lowest)) : MOTION;
  const contextValue: NumberStepperContext = hasLiveProp(local, ["size"])
    ? {
        inStepper: true,
        isAnimated,
        isCollapsible,
        get size() {
          return local.size;
        },
      }
    : { inStepper: true, isAnimated, isCollapsible, size: local.size };
  const classOf = (): string | ((values: NumberFieldRenderProps) => string) => composeTwRenderProps(local.class as never, slotsFor(local.size).base());
  const cls = hasLiveProp(local, ["class", "size"]) ? (values: NumberFieldRenderProps) => renderClass(classOf(), values) : classOf();

  // A function: Rivet JSX builds nodes eagerly, so the field is created inside the provider.
  const content = () => (
    <NumberFieldPrimitive
      data-animated={isAnimated ? "true" : undefined}
      data-slot="number-stepper"
      minValue={isCollapsible ? 0 : undefined}
      {...(rest as object)}
      class={cls as never}
      motion={motion}
    >
      {local.children === undefined ? (
        <NumberStepperGroup>
          <NumberStepperDecrementButton />
          <NumberStepperValue />
          <NumberStepperIncrementButton />
        </NumberStepperGroup>
      ) : (
        (local.children as Content)
      )}
    </NumberFieldPrimitive>
  );
  return (
    <Provider token={NumberStepperContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * NumberStepper Group
 * -----------------------------------------------------------------------------------------------*/
interface NumberStepperGroupProps extends GroupPrimitiveProps {}

/** Nothing there: an empty field counts as the lowest value. */
const isLowest = (state: NumberFieldState): boolean => {
  const value = committedValue(state);
  return isNaN(value) || value <= (minValue(state) ?? 0);
};
/** One step above it: the next minus takes the thing away. */
const isLast = (state: NumberFieldState): boolean => !isLowest(state) && valueAfterSteps(state, committedValue(state), -1) <= (minValue(state) ?? 0);

const NumberStepperGroup = (props: NumberStepperGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(NumberStepperContext);
  const state = useContext(NumberFieldStateContext);
  const isCollapsible = context.isCollapsible && state;
  const track = createRef<HTMLSpanElement>();
  const classOf = (): string | ((values: GroupRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).group());
  const cls = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]) ? (values: GroupRenderProps) => renderClass(classOf(), values) : classOf();
  if (isCollapsible)
    clientEffect(
      () => {
        if (!isLowest(state)) return;
        const group = track()?.parentElement;
        const page = group?.ownerDocument;
        const plus = group?.querySelector<HTMLElement>("[slot=increment]");
        // What had the focus is about to be hidden.
        if (!page || !plus || !group.contains(page.activeElement)) return;
        const time = performance.now();
        // The press that took the last one away is not over: its `mousedown` finds a disabled button and drops the focus.
        const keep = (event: FocusEvent): void => {
          if (!event.relatedTarget && page.hasFocus() && performance.now() - time < 400) queueMicrotask(() => plus.focus({ preventScroll: true }));
        };
        plus.focus({ preventScroll: true });
        plus.addEventListener("focusout", keep, { once: true });
      },
      { when: "interaction" },
    );

  return (
    <GroupPrimitive
      data-collapsible={isCollapsible ? "true" : undefined}
      data-collapsed={isCollapsible && isLowest(state) ? "true" : undefined}
      data-last={isCollapsible && isLast(state) ? "true" : undefined}
      data-slot="number-stepper-group"
      {...(rest as object)}
      class={cls as never}
    >
      {isCollapsible ? (
        <span ref={track} aria-hidden="true" class={slotsOf(context).track()} data-slot="number-stepper-track">
          <span />
        </span>
      ) : null}
      {local.children as Content}
    </GroupPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * NumberStepper Value
 * -----------------------------------------------------------------------------------------------*/
/** Accessors a Value function child gets. */
interface NumberStepperValueRenderProps {
  /** The committed number (`null` when empty). */
  value: () => number | null;
  /** The displayed text (`format(value)` or the field's formatted text). */
  text: () => string;
}

interface NumberStepperValueProps extends Omit<InputPrimitiveProps, "children"> {
  /** Formats the displayed value (the input keeps the field's own formatting for editing). */
  format?: (value: number | null) => string;
  /** Custom display, or a function of the value accessors. */
  children?: Content | ((values: NumberStepperValueRenderProps) => Content);
  /** Classes of the wrapper (`span.number-stepper__value`); `class` goes to the input. */
  wrapperClass?: string;
}

/**
 * Raw input text vs the animated display (user bug 2026-10-09: a stepper press focuses the input, React Aria, and the
 * display switched off on mere focus). The Value wrapper carries `data-editing` only while the user edits the text:
 * typing / IME / paste (`beforeinput`, `compositionstart`), caret moves and selection by keyboard, a pointer press in the
 * text. A step (buttons, ArrowUp / ArrowDown / PageUp / PageDown / Home / End, wheel), a commit (Enter) and blur clear
 * it, so the display shows again while the input keeps focus. A DOM attribute, no state: nothing to resume.
 */
function markEditing(wrapper: Element | null | undefined, on: boolean): void {
  if (!wrapper) return;
  if (on) wrapper.setAttribute("data-editing", "true");
  else wrapper.removeAttribute("data-editing");
}

/** The Value wrapper around an event's target (capture listeners: found from the target, not `currentTarget`). */
const valueWrapperOf = (event: Event): Element | null => (event.target as Element).closest("[data-slot=number-stepper-value]");
const editStart = (event: Event): void => markEditing(valueWrapperOf(event), true);
const editEnd = (event: Event): void => markEditing(valueWrapperOf(event), false);

const STEP_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", "Enter"]);
const CARET_KEYS = new Set(["ArrowLeft", "ArrowRight"]);

function valueKeyDown(event: KeyboardEvent): void {
  if (STEP_KEYS.has(event.key)) editEnd(event);
  else if (CARET_KEYS.has(event.key) || ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "a")) editStart(event);
}

/** Text edits (typing, paste, delete, undo); Enter's `insertLineBreak` (Chrome fires one after the keydown) commits. */
function valueBeforeInput(event: InputEvent): void {
  if (event.inputType !== "insertLineBreak" && event.inputType !== "insertParagraph") editStart(event);
}

function valuePointerDown(event: PointerEvent): void {
  if ((event.target as Element).localName === "input") editStart(event);
}

/** A stepper button press (pointer, keyboard or touch) is a step: the display shows the new value animated. */
function stepPressStart(event: { target: Element }): void {
  markEditing(event.target.closest("[data-slot=number-stepper]")?.querySelector("[data-slot=number-stepper-value]"), false);
}

/** Text the display can show, up to this many values. More are too many to look at, and long ranges have no words. */
const SAMPLED = 200;
/** The widest of them by letters. The font decides which is the widest in pixels, so a few are laid out. */
const KEPT = 8;

/** The longest texts of a range whose values have words. */
function longestTexts(state: NumberFieldState): string[] {
  const from = minValue(state) ?? 0;
  const to = maxValue(state) ?? Infinity;
  const texts = new Set<string>();
  for (let i = 0, value = from; i < SAMPLED; i++) {
    texts.add(state.valueLabel?.(value) ?? formatNumber(state, value));
    const next = valueAfterSteps(state, value, 1);
    if (next <= value || next > to) break;
    value = next;
  }
  return [...texts].sort((a, b) => b.length - a.length).slice(0, KEPT);
}

const NumberStepperValue = (props: NumberStepperValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format", "wrapperClass"]);
  const context = useContext(NumberStepperContext);
  const state = useContext(NumberFieldStateContext);
  const format = local.format;
  // The committed value (not the text being typed).
  const text = (): string => (format ? format(state ? state.value() : null) : state ? (valueWords(state) ?? formattedValue(state)) : "");
  const value = (): number | null => (state ? state.value() : null);
  const classOf = (): string | ((values: InputRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).input());
  const cls = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]) ? (values: InputRenderProps) => renderClass(classOf(), values) : classOf();
  const children = local.children;
  const isPlain = children == null;
  const display = createRef<HTMLSpanElement>();
  // The roll owns the text from the first change on, so the text is bound to the first one only: a resumed page rolls from what the
  // server printed.
  const first = signal(untrack(text));
  let last: number | null = untrack(value);
  let isTyped = false;
  // The end of an edit: what was typed stands there already.
  const typed = (event: Event): void => {
    if (!valueWrapperOf(event)?.hasAttribute("data-editing")) return;
    isTyped = true;
    setTimeout(() => (isTyped = false));
  };
  if (isPlain)
    clientEffect(
      () => {
        const next = text();
        const now = value();
        const node = display();
        if (node) untrack(() => show(node, next, now));
      },
      { when: "interaction" },
    );
  const show = (node: HTMLElement, next: string, now: number | null): void => {
    const before = last;
    last = now;
    if (isTyped || !context.isAnimated || node.closest("[data-counting]") || !isInView(node)) {
      stopNumberRoll(node);
      if (node.textContent !== next) node.textContent = next;
      return;
    }
    if (node.textContent === next) return;
    const direction = (now ?? 0) < (before ?? 0) ? -1 : 1;
    // Digits roll. Words, and a number that takes their place, come in as a whole.
    if (
      /\p{Nd}/u.test(next) &&
      !(state && valueWords(state)) &&
      /^\P{L}*\p{Nd}/u.test(node.textContent ?? "") &&
      canRoll(node, [next, node.textContent ?? ""])
    ) {
      rollNumber(node, next, { value: now ?? 0, previousValue: before ?? 0, motion: "step", decimal: state ? decimalSign(state) : undefined });
      return;
    }
    stopNumberRoll(node);
    node.textContent = next;
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      node.animate?.([{ opacity: 0, transform: `translateY(${direction * 40}%)` }, {}], { duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" });
  };
  onCleanup(() => {
    const node = untrack(display);
    if (node) stopNumberRoll(node);
  });

  return (
    <span
      class={composeSlotClassName(slotsOf(context).value, local.wrapperClass)}
      data-empty={value() === null || Number.isNaN(value()) ? "true" : undefined}
      data-slot="number-stepper-value"
      onBeforeInputCapture={(e) => valueBeforeInput(e)}
      onCompositionStartCapture={(e) => editStart(e)}
      onKeyDownCapture={(e) => {
        if (e.key === "Enter") typed(e);
        valueKeyDown(e);
      }}
      onPointerDownCapture={(e) => valuePointerDown(e)}
      onWheelCapture={(e) => editEnd(e)}
      onFocusOutCapture={(e) => {
        typed(e);
        editEnd(e);
      }}
    >
      <InputPrimitive data-slot="number-stepper-input" {...(rest as object)} class={cls as never} />
      {isPlain ? (
        <span ref={display} aria-hidden="true" class={slotsOf(context).display()} data-slot="number-stepper-display" id={state?.valueLabelId}>
          {untrack(first)}
        </span>
      ) : (
        <span aria-hidden="true" class={slotsOf(context).display()} data-slot="number-stepper-display" id={state?.valueLabelId}>
          {typeof children === "function" && !isSlot(children)
            ? (children as (v: NumberStepperValueRenderProps) => Content)({ value, text })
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

/* -------------------------------------------------------------------------------------------------
 * NumberStepper Buttons
 * -----------------------------------------------------------------------------------------------*/
interface NumberStepperButtonProps extends Omit<ButtonPrimitiveProps, "slot"> {}

const NumberStepperDecrementButton = (props: NumberStepperButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPressStart"]);
  const onPressStart = local.onPressStart;
  const context = useContext(NumberStepperContext);
  const classOf = (): string | ((values: ButtonRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).decrementButton());
  const cls = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]) ? (values: ButtonRenderProps) => renderClass(classOf(), values) : classOf();

  return (
    <ButtonPrimitive
      data-slot="number-stepper-decrement-button"
      slot="decrement"
      {...(rest as object)}
      class={cls as never}
      onPressStart={(e: PressEvent) => {
        stepPressStart(e);
        onPressStart?.(e);
      }}
    >
      {(local.children as Content) ?? <Icon data-slot="number-stepper-decrement-icon" icon={Minus} />}
      {local.children === undefined && context.isCollapsible ? <Icon data-slot="number-stepper-remove-icon" icon={Trash2} /> : null}
    </ButtonPrimitive>
  );
};

const NumberStepperIncrementButton = (props: NumberStepperButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPressStart"]);
  const onPressStart = local.onPressStart;
  const context = useContext(NumberStepperContext);
  const state = useContext(NumberFieldStateContext);
  const isCollapsible = context.isCollapsible && state;
  const classOf = (): string | ((values: ButtonRenderProps) => string) => composeTwRenderProps(local.class as never, slotsOf(context).incrementButton());
  const cls = hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"]) ? (values: ButtonRenderProps) => renderClass(classOf(), values) : classOf();

  return (
    <ButtonPrimitive
      data-slot="number-stepper-increment-button"
      slot="increment"
      {...(isCollapsible ? { excludeFromTabOrder: (() => !isLowest(state)) as never } : undefined)}
      {...(rest as object)}
      class={cls as never}
      onPressStart={(e: PressEvent) => {
        stepPressStart(e);
        onPressStart?.(e);
      }}
    >
      {(local.children as Content) ?? <Icon data-slot="number-stepper-increment-icon" icon={Plus} />}
    </ButtonPrimitive>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export { NumberStepperRoot, NumberStepperGroup, NumberStepperValue, NumberStepperDecrementButton, NumberStepperIncrementButton, NumberStepperContext };
export type {
  NumberStepperRootProps,
  NumberStepperGroupProps,
  NumberStepperValueProps,
  NumberStepperValueRenderProps,
  NumberStepperButtonProps,
  NumberFieldRenderProps as NumberStepperRenderProps,
};
