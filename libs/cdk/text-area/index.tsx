// Ported from react-aria-components TextArea (packages/react-aria-components/src/TextArea.tsx), Apache-2.0, © Adobe.
// A native `<textarea>` with hover / focus / focus-visible state (`data-hovered`, `data-focused`,
// `data-focus-visible`, `data-disabled`, `data-invalid`); fields provide `TextAreaContext`.
// Rivet: as `../input/index.tsx` (accessor render props, bindings over hover / focus-ring signals).
// `render` (RAC DOMRenderProps): given, the attributes go to `render(attrs, InputRenderProps)` instead of the default element.
import { createContext } from "@rivetjs/reactivity";
import { slottedContext } from "../slots/index.tsx";
import { mergeIds } from "../utils/id.ts";
import { type DOMRenderProps } from "../utils/render.ts";
import type { InputRenderProps } from "../input/index.tsx";
import {
  contextProps,
  type ClassNameOrFunction,
  type ContextValue,
  type AccessorProps,
  type HTMLProps,
  type RefValue,
  type SlotProps,
  type StyleOrFunction,
} from "../slots/index.tsx";
import type { HoverEvents } from "../utils/types.ts";

import { isHiddenPart } from "../collections/hidden.ts";
import { slotProbing } from "#server";
import { fieldAttributes, textFieldState } from "../input/field.tsx";

export type { InputRenderProps } from "../input/index.tsx";

export interface TextAreaProps extends AccessorProps<HTMLProps<"textarea">, "autoFocus">, HoverEvents, SlotProps, DOMRenderProps<"textarea", InputRenderProps> {
  /**
   * The CSS class of the element. A function may be provided to compute the class based on component state.
   *
   * @default "rv-TextArea"
   */
  class?: ClassNameOrFunction<InputRenderProps>;
  /** The inline style of the element. A function may be provided to compute the style based on component state. */
  style?: StyleOrFunction<InputRenderProps>;
  ref?: RefValue<HTMLTextAreaElement>;
}

export const TextAreaContext = createContext<ContextValue<TextAreaProps, HTMLTextAreaElement>>({});

/** A textarea allows a user to input multi-line text. */
export function TextArea(props: TextAreaProps) {
  // RAC createHideableComponent: nothing in the collection build pass (its context providers are absent).
  if (slotProbing) {
    // A field's server slot probe: an own `id` merges into the field's input id now (RA mergeIds, as `Input`), so the
    // Label that renders before this TextArea writes `for` = this id.
    const own = (props as { id?: unknown }).id;
    const ctxId = (slottedContext(TextAreaContext, props.slot) as { id?: unknown } | null | undefined)?.id;
    if (typeof own === "string" && own && typeof ctxId === "string" && ctxId) mergeIds(ctxId, own);
    return null;
  }
  if (isHiddenPart()) return null;
  const [merged, ref] = contextProps(props, props.ref, TextAreaContext);
  const field = textFieldState(merged as never, { className: "rv-TextArea", hoverStops: false });
  const { domProps, slot, rp, values } = field;
  if (field.render) return (field.render as NonNullable<TextAreaProps["render"]>)(fieldAttributes(field, ref as never) as never, values);
  return (
    <textarea
      {...domProps}
      slot={slot}
      ref={ref as never}
      class={rp.class()}
      style={rp.style()}
      data-focused={values.isFocused() || undefined}
      data-disabled={values.isDisabled() || undefined}
      data-hovered={values.isHovered() || undefined}
      data-focus-visible={values.isFocusVisible() || undefined}
      data-invalid={values.isInvalid() || undefined}
    />
  );
}
