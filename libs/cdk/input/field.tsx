// The state that `Input` and `TextArea` share: hover, focus and validity over the props of a native field.
// Ported from react-aria-components `Input` / `TextArea`, Apache-2.0, © Adobe.
import { untrack } from "@rivetjs/reactivity";
import { hasLive, liveAt, liveOmit, readOnce } from "../utils/live.tsx";
import { liveRenderProps, renderProps, type RefValue } from "../slots/index.tsx";
import { useFocusRing } from "../focus/focus-ring.tsx";
import { hoverProps } from "../interactions/hover.tsx";
import { mergeInto } from "../interactions/merge-props.tsx";
import { read, type MaybeAccessor } from "../interactions/utils.ts";
import type { InputProps, InputRenderProps } from "./index.tsx";

/** The props of either field, with those of the context around it. */
type GivenFieldProps = Omit<InputProps, "render"> & { render?: unknown } & Record<string, unknown>;

/** What tells one field from the other. */
interface FieldKind {
  /** The class of a field that brings none of its own. */
  className: string;
  /** Whether a disabled field stops telling about the mouse over it (RAC passes this for `Input` only). */
  hoverStops: boolean;
}

/** Works out the state of a native text field. The component writes the element, with its events and marks. */
export function textFieldState(merged: GivenFieldProps, { className, hoverStops }: FieldKind) {
  // Live props (P5): read-once keys untracked, the rest forwarded unread (`liveOmit`); class / style from a live view.
  const live = hasLive(merged);
  const {
    onHoverStart,
    onHoverEnd,
    onHoverChange,
    class: ownClass,
    style,
    slot,
    render,
  } = readOnce(merged, ["onHoverStart", "onHoverEnd", "onHoverChange", "class", "style", "slot", "render"] as const);
  const rest = liveOmit(merged, ["onHoverStart", "onHoverEnd", "onHoverChange", "class", "style", "slot", "render"] as const) as Record<string, unknown>;
  // Context values may be accessors (fields provide reactive `aria-invalid`, `disabled`, …): read in bindings.
  const disabledValue = liveAt(rest, "disabled");
  const invalidValue = liveAt(rest, "aria-invalid");
  const disabled = () => !!read(disabledValue);
  const isInvalid = () => {
    const v = read(invalidValue);
    return !!v && v !== "false";
  };
  const hover = hoverProps({ onHoverStart, onHoverEnd, onHoverChange, isDisabled: hoverStops ? disabled : undefined }, rest);
  const isHovered = hover.isHovered;
  const { isFocused, isFocusVisible, focusProps } = useFocusRing({
    isTextInput: true,
    autoFocus: untrack(() => read(rest.autoFocus as MaybeAccessor<boolean | undefined>)),
  });
  const values: InputRenderProps = { isHovered, isFocused, isFocusVisible, isDisabled: disabled, isInvalid };
  const rp = renderProps<InputRenderProps>(
    {
      class: ownClass,
      style,
      values,
      defaultClassName: className,
    },
    live ? (liveRenderProps(merged as object, ["class", "style"]) as never) : undefined,
  );
  // Accessor values are resolved by the element spread (ACCESSOR RULE).
  // `rest` is this part's own (read no more below): the static path merges into it in place.
  const domProps = mergeInto(rest, focusProps, hover.hoverProps) as Record<string, unknown>;
  return { domProps, slot: slot ?? undefined, render, rp, values };
}

/** The attributes for a `render` function of the app, the changing ones as accessors. */
export const fieldAttributes = ({ domProps, slot, rp, values }: ReturnType<typeof textFieldState>, ref: RefValue<never>) => ({
  ...domProps,
  slot,
  ref,
  class: () => rp.class(),
  style: () => rp.style(),
  "data-focused": () => values.isFocused() || undefined,
  "data-disabled": () => values.isDisabled() || undefined,
  "data-hovered": () => values.isHovered() || undefined,
  "data-focus-visible": () => values.isFocusVisible() || undefined,
  "data-invalid": () => values.isInvalid() || undefined,
});
