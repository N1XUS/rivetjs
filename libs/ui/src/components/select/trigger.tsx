// Ported from HeroUI v3.2.6 packages/react/src/components/select/select.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import {
  SelectStateContext,
  SelectValue as SelectValuePrimitive,
  clearSelection as clearSelectValue,
  selectedKeys,
} from "@rivetjs/cdk/select/parts";
import type {
  SelectState,
  SelectValueProps as SelectValuePrimitiveProps,
  SelectValueRenderProps,
} from "@rivetjs/cdk/select/parts";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ListMotionContext } from "../../utils/motion-context.ts";
import { moveValue } from "../../utils/value-motion.ts";
import { SelectTags } from "./tags.tsx";
import { pressTagKey } from "../../utils/selected-tags/keys.ts";
import { SelectContext, slotsOf } from "./context.ts";

/** Whether nothing is chosen, so there is nothing to clear. */
const isSelectionEmpty = (state: SelectState<any> | null): boolean =>
  state ? selectedKeys(state).length === 0 : true;

/**
 * Whether the Select around this element has a clear button. Asked at the key press: a page from the server
 * runs no mount code that could count them.
 */
const hasClearButton = (el: Element): boolean =>
  !!el.closest('[data-slot="select"]')?.querySelector('[data-slot="select-clear-button"]');

/** Props of the button that shows the value and opens the list. */
export interface SelectTriggerProps extends ButtonProps {}

/**
 * The button that looks like a field. It opens the list, and with a clear button inside Backspace or Delete
 * clears the choice.
 */
export const SelectTrigger = (props: SelectTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "onKeyDown"]);
  const context = useContext(SelectContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  const userKeyDown = local.onKeyDown;
  const onClear = context.onClear;
  /** The class of the trigger, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as
      string | ((v: ButtonRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: ButtonRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <Button
      class={cls as never}
      data-slot="select-trigger"
      {...(rest as ButtonProps)}
      // Nothing in a button can take the focus, so clearing needs a key, but only next to a clear button.
      onKeyDown={(
        e: KeyboardEvent & {
          /** Lets the key go on to the button and the field. */
          continuePropagation(): void;
        },
      ) => {
        userKeyDown?.(e as never);
        // Enter has already opened the list here, so the keys do not ask whether it is closed.
        if (pressTagKey(context.marks, e)) return;
        const isClearKey = e.key === "Backspace" || e.key === "Delete";
        const canClear = hasClearButton(e.currentTarget as Element) && !isSelectionEmpty(state);
        if (!isClearKey || !canClear || !state || state.isOpen()) {
          // useKeyboard swallows propagation unless a handler opts back in.
          e.continuePropagation();
          return;
        }
        e.preventDefault();
        clearSelectValue(state, e);
        onClear?.();
      }}
    />
  );
};

/** Props of the text of what is chosen. `children` may be a function that draws it another way. */
export interface SelectValueProps extends Omit<SelectValuePrimitiveProps, "motion"> {}

/** What is chosen, or the placeholder while nothing is. It moves when the choice changes. */
export const SelectValue = (props: SelectValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SelectContext);
  const isStill = useContext(ListMotionContext).isAnimated === false;
  // Several options come as tags: one line, however many there are.
  const isMultiple =
    (useContext(SelectStateContext) as SelectState<any> | null)?.selectionMode === "multiple";
  /** The class of the value, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.value()) as
      string | ((v: SelectValueRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: SelectValueRenderProps) => renderClass(classOf(), values)
    : classOf();

  if (isMultiple && local.children === undefined)
    return (
      <SelectValuePrimitive
        class={cls as never}
        data-slot="select-value"
        {...(rest as SelectValuePrimitiveProps)}
      >
        <SelectTags />
      </SelectValuePrimitive>
    );

  return (
    <SelectValuePrimitive
      class={cls as never}
      data-slot="select-value"
      motion={isStill ? undefined : moveValue}
      {...(rest as SelectValuePrimitiveProps)}
    >
      {local.children as never}
    </SelectValuePrimitive>
  );
};

/** Props of our own for the arrow at the end of the trigger. */
export interface SelectIndicatorProps {
  /**
   * An icon of yours in place of the arrow. It gets `data-open` around it while the list is open.
   * @default an arrow that folds up while the list is open
   */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the arrow, together with everything a `span` takes. */
export type SelectIndicatorSpanProps = SelectIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof SelectIndicatorProps>;

/** The arrow at the end of the trigger, which shows whether the list is open. */
export const SelectIndicator = (props: SelectIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SelectContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  /** Whether the list is open now. Outside of a `Select` it never is. */
  const isOpen = (): boolean => state?.isOpen() ?? false;

  if (local.children) {
    return (
      <dom.span
        {...(rest as {})}
        class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
        data-slot="select-indicator"
        data-open={isOpen() || undefined}
      >
        {local.children}
      </dom.span>
    );
  }

  // Two bars of `morph-icon.css` that fold up on `data-open`: no icon to load and no code.
  return (
    <dom.span
      aria-hidden="true"
      class={[composeSlotClassName(slotsOf(context)?.indicator, local.class), "morph-chevron"]
        .join(" ")
        .trim()}
      data-open={isOpen() || undefined}
      data-slot="select-default-indicator"
      {...(rest as {})}
    />
  );
};

/** Props of our own for the button that clears the choice. */
export interface SelectClearButtonProps {
  /** An icon of yours in place of the cross. @default a cross */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the clear button, together with everything a `span` takes. */
export type SelectClearButtonSpanProps = SelectClearButtonProps &
  Omit<JSX.IntrinsicElements["span"], keyof SelectClearButtonProps>;

/**
 * The cross in the trigger that clears the choice. By keyboard, Backspace or Delete on the trigger does it.
 */
export const SelectClearButton = (props: SelectClearButtonSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "onPointerDown"]);
  const context = useContext(SelectContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  const rootDisabled = context.isDisabled;
  const onClear = context.onClear;
  const userClick = local.onClick as ((e: MouseEvent) => void) | undefined;
  const userPointerDown = local.onPointerDown as ((e: PointerEvent) => void) | undefined;

  return (
    <dom.span
      aria-hidden
      class={slotsOf(context)?.clearButton({ class: local.class }) ?? local.class}
      data-empty={isSelectionEmpty(state) || undefined}
      data-slot="select-clear-button"
      {...(rest as {})}
      onClick={(
        e: MouseEvent & {
          /** The clear button, also when its icon was hit. */
          currentTarget: HTMLElement;
        },
      ) => {
        e.preventDefault();
        e.stopPropagation();
        // Here, not on pointer down: that also fires for the second and the middle mouse button.
        const trigger = e.currentTarget.closest("button");
        const isDisabled = trigger ? trigger.disabled : (rootDisabled ?? false);
        if (!isDisabled && state && !isSelectionEmpty(state)) {
          clearSelectValue(state, e);
          onClear?.();
        }
        userClick?.(e);
      }}
      onPointerDown={(e: PointerEvent) => {
        // Keeps the list closed. The default stays: the focus lands on the trigger, where the key works.
        e.stopPropagation();
        userPointerDown?.(e);
      }}
    >
      {local.children ?? <Icon icon={X} data-slot="select-clear-button-icon" />}
    </dom.span>
  );
};
