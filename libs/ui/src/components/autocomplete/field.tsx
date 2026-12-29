// Ported from HeroUI v3.2.6 packages/react/src/components/autocomplete/autocomplete.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import { isHidden } from "@rivetjs/cdk/collections/components";
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { mergeRefs } from "@rivetjs/cdk/interactions/merge-props";
import {
  SelectStateContext,
  SelectValue as SelectValuePrimitive,
  clearSelection as clearSelectValue,
  toggleSelect,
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
import { AutocompleteTags } from "./tags.tsx";
import { pressTagKey } from "../../utils/selected-tags/keys.ts";
import { AutocompleteContext, isSelectionEmpty, slotsOf } from "./context.ts";

/** Props of the box that shows the value and opens the panel. */
interface AutocompleteTriggerProps extends GroupPrimitiveProps {}

/** Whether a click hit the clear button, which stands in the trigger. */
const isOnClearButton = (event: MouseEvent): boolean =>
  !!(event.target as Element | null)?.closest?.(
    '[data-slot="autocomplete-clear-button"], [data-slot="selected-tag-remove"]',
  );

/**
 * The box that looks like a field. A press anywhere on it opens the panel, except on the clear button. It is a group, so that a
 * clear button and tags can stand in it.
 */
const AutocompleteTrigger = (props: AutocompleteTriggerProps): JSX.Element | null => {
  // The Select draws its children once more only to count the options.
  if (isHidden()) return null;
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onClick", "ref"]);
  const context = useContext(AutocompleteContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  const isDisabled = local.isDisabled ?? context.isDisabled ?? false;
  const userClick = local.onClick as ((e: MouseEvent) => void) | undefined;
  const userRef = local.ref;
  const triggerRef = context.triggerRef;
  const groupRef =
    userRef && triggerRef ? mergeRefs(triggerRef as never, userRef as never) : (triggerRef ?? userRef);
  /** The class of this part, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.trigger()) as
      string | ((v: GroupRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: GroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  return (
    <GroupPrimitive
      ref={groupRef as never}
      class={cls as never}
      data-slot="autocomplete-trigger"
      isDisabled={isDisabled}
      onClick={(e: MouseEvent) => {
        if (isOnClearButton(e)) return;
        userClick?.(e);
        // The group hears clicks also while it is disabled.
        if (state && !isDisabled) toggleSelect(state);
      }}
      {...(rest as GroupPrimitiveProps)}
    >
      {local.children}
    </GroupPrimitive>
  );
};

/** Props of the text of what is chosen. `children` may be a function that draws it another way. */
interface AutocompleteValueProps extends Omit<SelectValuePrimitiveProps, "motion"> {}

/** What is chosen, or the placeholder while nothing is. It moves when the choice changes. */
const AutocompleteValue = (props: AutocompleteValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AutocompleteContext);
  const isStill = useContext(ListMotionContext).isAnimated === false;
  // Several options come as tags: one line, however many there are.
  const isMultiple =
    (useContext(SelectStateContext) as SelectState<any> | null)?.selectionMode === "multiple";
  /** The class of this part, ours and the app's together. */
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
        data-slot="autocomplete-value"
        {...(rest as SelectValuePrimitiveProps)}
      >
        <AutocompleteTags />
      </SelectValuePrimitive>
    );

  return (
    <SelectValuePrimitive
      class={cls as never}
      data-slot="autocomplete-value"
      motion={isStill ? undefined : moveValue}
      {...(rest as SelectValuePrimitiveProps)}
    >
      {local.children as never}
    </SelectValuePrimitive>
  );
};

/** Props of our own for the arrow at the end of the trigger. */
interface AutocompleteIndicatorProps {
  /**
   * An icon of yours in place of the arrow. It gets `data-open` around it while the panel is open.
   * @default an arrow that folds up while the panel is open
   */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the arrow, together with everything a `span` takes. */
type AutocompleteIndicatorSpanProps = AutocompleteIndicatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof AutocompleteIndicatorProps>;

/** The arrow at the end of the trigger. It is the button that takes the focus and opens the panel with the keys. */
const AutocompleteIndicator = (props: AutocompleteIndicatorSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AutocompleteContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  /** Whether the panel is open now. Outside of an `Autocomplete` it never is. */
  const isOpen = (): boolean => state?.isOpen() ?? false;

  return (
    <ButtonPrimitive
      onKeyDown={(event) => {
        // The button keeps every key to itself unless it is told to let it go on.
        if (!pressTagKey(context.marks, event as never)) event.continuePropagation();
      }}
    >
      {local.children ? (
        <dom.span
          {...(rest as {})}
          class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
          data-slot="autocomplete-indicator"
          data-open={isOpen() || undefined}
        >
          {local.children}
        </dom.span>
      ) : (
        // Two bars of `morph-icon.css` that fold up on `data-open`: no icon to load and no code.
        <dom.span
          aria-hidden="true"
          class={[composeSlotClassName(slotsOf(context)?.indicator, local.class), "morph-chevron"]
            .join(" ")
            .trim()}
          data-open={isOpen() || undefined}
          data-slot="autocomplete-default-indicator"
          {...(rest as {})}
        />
      )}
    </ButtonPrimitive>
  );
};

/** Props of our own for the button that clears the choice. */
interface AutocompleteClearButtonProps {
  /** Drawn in place of our cross, such as an icon of yours. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the clear button, together with everything a `button` takes. */
type AutocompleteClearButtonButtonProps = AutocompleteClearButtonProps &
  Omit<JSX.IntrinsicElements["button"], keyof AutocompleteClearButtonProps>;

/** Clears the choice without opening the panel. Hidden while nothing is chosen, and never in the way of the Tab key. */
const AutocompleteClearButton = (props: AutocompleteClearButtonButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const context = useContext(AutocompleteContext);
  const state = useContext(SelectStateContext) as SelectState<any> | null;
  const onClear = context.onClear;
  const userClick = local.onClick as ((e: MouseEvent) => void) | undefined;

  return (
    <dom.button
      aria-hidden={isSelectionEmpty(state) || undefined}
      aria-label="Clear selection"
      class={slotsOf(context)?.clearButton({ class: local.class }) ?? local.class}
      data-empty={isSelectionEmpty(state) || undefined}
      data-slot="autocomplete-clear-button"
      disabled={context.isDisabled ?? false}
      tabIndex={-1}
      type="button"
      onClick={(e: MouseEvent) => {
        if (state) clearSelectValue(state, e);
        onClear?.();
        userClick?.(e);
      }}
      {...(rest as {})}
    >
      {local.children ?? <Icon icon={X} data-slot="autocomplete-clear-button-icon" />}
    </dom.button>
  );
};

export { AutocompleteTrigger, AutocompleteValue, AutocompleteIndicator, AutocompleteClearButton };
export type {
  AutocompleteTriggerProps,
  AutocompleteValueProps,
  AutocompleteIndicatorProps,
  AutocompleteIndicatorSpanProps,
  AutocompleteClearButtonProps,
  AutocompleteClearButtonButtonProps,
};
