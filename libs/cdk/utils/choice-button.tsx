// The state that `RadioButton`, `SwitchButton` and `CheckboxButton` share: a label around a hidden native input.
// Ported from react-aria-components `Radio` / `Switch` / `Checkbox`, Apache-2.0, © Adobe.
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { useFocusRing } from "../focus/focus-ring.tsx";
import { hoverProps } from "../interactions/hover.tsx";
import { mergeInto, mergeProps } from "../interactions/merge-props.tsx";
import { renderPropsOf, type RefValue, type RenderProps } from "../slots/index.tsx";
import { globalDOMProps } from "./dom-props.ts";
import type { HoverEvents } from "./types.ts";

/** What the root of a choice hands to its button. */
interface ChoiceParts {
  /** Attributes and events of the label. */
  labelProps: Record<string, unknown>;
  /** Attributes and events of the native input. */
  inputProps: Record<string, unknown>;
  /** The class of a button that brings none of its own. */
  defaultClassName: string;
  /** Whether the choice is made right now. */
  isSelected: () => boolean;
  /** Whether nobody can change it. */
  isDisabled: () => boolean;
  /** Whether it is only shown, still focusable. */
  isReadOnly: () => boolean;
  /** Whether a finger or a key holds it down. */
  isPressed: () => boolean;
  /** Whether the form refuses the present choice. */
  isInvalid: () => boolean;
  /** Whether the form asks for a choice. */
  isRequired: () => boolean;
}

/** Works out the state of a choice button. The component writes the label, with its marks and the input inside. */
export function choiceButton<More extends object>(props: RenderProps<never> & HoverEvents, parts: ChoiceParts, owned: readonly string[], more?: More) {
  const { labelProps, inputProps, defaultClassName, isSelected, isDisabled, isReadOnly, isPressed, isInvalid, isRequired } = parts;
  const { isFocused, isFocusVisible, focusProps } = useFocusRing();
  const { onHoverStart, onHoverEnd, onHoverChange } = props;
  const cannotChange = () => isDisabled() || isReadOnly();
  const { hoverProps: hover, isHovered } = hoverProps({ onHoverStart, onHoverEnd, onHoverChange, isDisabled: cannotChange }, props);
  const values = { isSelected, isPressed, isHovered, isFocused, isFocusVisible, isDisabled, isReadOnly, isInvalid, isRequired, ...(more as More) };
  return {
    values,
    rp: renderPropsOf(props, { defaultClassName, values: values as never }),
    // `globalDOMProps` returns a fresh bag: merged into in place (static path).
    dom: mergeInto(globalDOMProps(props, owned), labelProps, hover) as Record<string, unknown>,
    input: mergeProps(inputProps, focusProps) as Record<string, unknown>,
  };
}

/** The attributes for a `render` function of the app, the changing ones as accessors. `content` draws the inside. */
export const choiceAttributes = (
  { dom, rp, values }: ReturnType<typeof choiceButton>,
  ref: RefValue<HTMLLabelElement> | undefined,
  slot: string | undefined,
  content: () => JSX.Element,
) => ({
  ...dom,
  ref,
  class: () => rp.class(),
  style: () => rp.style(),
  slot,
  "data-selected": () => values.isSelected() || undefined,
  "data-pressed": () => values.isPressed() || undefined,
  "data-hovered": () => values.isHovered() || undefined,
  "data-focused": () => values.isFocused() || undefined,
  "data-focus-visible": () => values.isFocusVisible() || undefined,
  "data-disabled": () => values.isDisabled() || undefined,
  "data-readonly": () => values.isReadOnly() || undefined,
  "data-invalid": () => values.isInvalid() || undefined,
  "data-required": () => values.isRequired() || undefined,
  children: content,
});
