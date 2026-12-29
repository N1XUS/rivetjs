import { ButtonContext } from "@rivetjs/cdk/button";
import { isHiddenPart } from "@rivetjs/cdk/collections/hidden";
import { FocusableContext } from "@rivetjs/cdk/interactions/focus";
import { PressResponderContext } from "@rivetjs/cdk/interactions/press";
import { useContext } from "@rivetjs/reactivity";
import { createId } from "@rivetjs/runtime/id";

/**
 * Whether something around the button hands it props or behaviour, such as the trigger of a dialog or a
 * tooltip.
 */
const given = (value: unknown): boolean => value != null && (typeof value !== "object" || Object.keys(value).length > 0);

/**
 * Whether the button has nothing to react to: the build proved that its props are plain data, it sends no
 * form, and nothing around it adds behaviour. The server and the browser have to come to the same answer.
 */
export function inertButton(props: object): boolean {
  const p = props as {
    /** `1` where the build proved that all props are plain data. */
    $native?: unknown;
    /** What the button is to a form. Only a plain one can do without code. */
    type?: unknown;
  };
  // A submit or reset button belongs to its form, which wakes up with the press and then checks its fields.
  return (
    p.$native === 1 &&
    (p.type === undefined || p.type === "button") &&
    !isHiddenPart() &&
    !given(useContext(ButtonContext)) &&
    !given(useContext(PressResponderContext)) &&
    !given(useContext(FocusableContext))
  );
}

// @rivet-class-join inertAttrs(2)
/** The attributes of the plain `<button>`: the same ones, with the same id, as the cdk button would write. */
export function inertAttrs(props: object, slot: string, cls: string): Record<string, unknown> {
  const p = props as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key in p) if (key.startsWith("data-") || key.startsWith("aria-")) out[key] = p[key];
  out["data-slot"] = slot;
  out.type = p.type ?? "button";
  out.id = p.id ?? createId(); // the cdk Button's `aria.id ?? createId()`: same ids as the cdk path
  out.class = cls;
  // An own `data-radius` of the app wins, as it does on the cdk button.
  if (!("data-radius" in p)) out["data-radius"] = p.radius;
  if (p.isDisabled) ((out.disabled = true), (out["data-disabled"] = "true"));
  return out;
}
