// Ported from HeroUI v3.2.6 packages/react/src/components/close-button/close-button.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive, ButtonContext } from "@rivetjs/cdk/button";
import { isHiddenPart } from "@rivetjs/cdk/collections/hidden";
import { FocusableContext } from "@rivetjs/cdk/interactions/focus";
import { PressResponderContext } from "@rivetjs/cdk/interactions/press";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import { createId } from "@rivetjs/runtime/id";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import type { CloseButtonVariants } from "../../../styles/src/components/close-button/index.ts";
import { closeButtonVariants } from "../../../styles/src/components/close-button/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

/** Props of the button: its icon, whether it can be used, and what happens on a press. */
interface CloseButtonRootProps extends ButtonPrimitiveProps, CloseButtonVariants {}

// A mark for the build, which may draw a plain `<button>` here. What it promises: `../button/CLAUDE.md`.
// @rivet-native CloseButtonRoot(children,class,variant,isDisabled,id)
/**
 * Whether something around the button hands it props or behaviour, such as the trigger of a dialog or a
 * tooltip.
 */
const given = (value: unknown): boolean =>
  value != null && (typeof value !== "object" || Object.keys(value).length > 0);

/**
 * Whether the button has nothing to react to: the build proved that its props are plain data, it sends no
 * form, and nothing around it adds behaviour. The server and the browser have to come to the same answer.
 */
function inertButton(props: object): boolean {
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
function inertAttrs(props: object, slot: string, cls: string): Record<string, unknown> {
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

/**
 * The small button that closes what it stands in, such as an alert or a dialog. It shows a cross unless
 * `children` say otherwise, and screen readers read "Close" unless `aria-label` does.
 */
const CloseButtonRoot = (props: CloseButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "slot", "style", "variant"]);
  /** The class of the button, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class as never, closeButtonVariants({ variant: local.variant }));
  const cls = hasLiveProp(local, ["class", "variant"])
    ? (values: unknown) => renderClass(classOf(), values)
    : classOf();
  if (inertButton(props)) {
    const attrs = inertAttrs(props, "close-button", cls as string);
    // Two returns: a fixed cross needs no marker in the page for a child that may change.
    if (local.children == null)
      return (
        <button aria-label="Close" {...attrs}>
          <Icon icon={X} size={16} data-slot="close-button-icon" />
        </button>
      );
    return (
      <button aria-label="Close" {...attrs}>
        {local.children as never}
      </button>
    );
  }

  return (
    <ButtonPrimitive
      aria-label="Close"
      class={cls as never}
      data-slot="close-button"
      slot={local.slot}
      style={local.style}
      type="button"
      {...rest}
    >
      {local.children ?? <Icon icon={X} size={16} data-slot="close-button-icon" />}
    </ButtonPrimitive>
  );
};

export { CloseButtonRoot };

export type { CloseButtonRootProps };
