// Ported from HeroUI v3.2.6 packages/react/src/components/button/button.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive, ButtonContext } from "@rivetjs/cdk/button";
import { isHiddenPart } from "@rivetjs/cdk/collections/hidden";
import { FocusableContext } from "@rivetjs/cdk/interactions/focus";
import { PressResponderContext } from "@rivetjs/cdk/interactions/press";
import type { ButtonProps as ButtonPrimitiveProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { useContext } from "@rivetjs/reactivity";
import { createId } from "@rivetjs/runtime/id";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ButtonVariants } from "../../../styles/src/components/button/index.ts";
import { buttonVariants } from "../../../styles/src/components/button/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { FormFieldsContext } from "../../utils/form-fields.ts";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";

import { BUTTON_GROUP_CHILD, ButtonGroupContext } from "../button-group/button-group-context.ts";

/** Props of the button: how it looks, whether it can be used, and what happens on a press. */
interface ButtonRootProps extends ButtonPrimitiveProps, ButtonVariants {
  /**
   * `false` keeps a button in a `ButtonGroup` out of what the group says about size, colour, width and being
   * disabled.
   */
  [BUTTON_GROUP_CHILD]?: boolean;
  /**
   * The class worked out by the build where all props of the look are constants. Never passed by hand.
   * @internal
   */
  $cls?: string;
  /**
   * For a button in the corner of something with padding, such as a card: its corners run parallel to that
   * corner, in place of a pill.
   */
  radius?: "concentric";
}

/** The name of the prop that brings the class from the build. */
const CLASS_PROP = "$cls";
/** The props that change the class of the button. */
const STYLE_PROPS = ["class", "fullWidth", "isIconOnly", "size", "variant"] as const;
/** What a group around it says that changes the class of the button. */
const GROUP_STYLE_PROPS = ["fullWidth", "size", "variant"] as const;
/** The props that are read here. All others go on to the cdk button. */
const OWN_PROPS = [
  "children",
  ...STYLE_PROPS,
  "isDisabled",
  "radius",
  "slot",
  "style",
  BUTTON_GROUP_CHILD,
  CLASS_PROP,
] as const;

// Three marks for the build, each a lighter button where a page allows it. What they promise: `CLAUDE.md`.
// @rivet-class ButtonRoot(fullWidth,isIconOnly,size,variant) buttonVariants with(ButtonGroupContext)

// @rivet-native ButtonRoot(children,class,variant,size,fullWidth,isIconOnly,isDisabled,type,id,radius)

// @rivet-native-lite ButtonRoot(children,variant,size,fullWidth,isIconOnly,id,radius,type=button,isDisabled*,onPress!) ButtonLite(./button-lite.tsx)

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
 * A button in the look of the library. In a `ButtonGroup` it takes from the group what it does not say
 * itself, and in a `Form` with a store the submit button is pending while the form is sent.
 */
const ButtonRoot = (props: ButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  // Any button under a group counts as its own, also one that stands deeper inside.
  const shouldUseContext = local[BUTTON_GROUP_CHILD] !== false;
  const buttonGroupContext = shouldUseContext ? useContext(ButtonGroupContext) : undefined;

  /** The size of the button: its own, else the one of the group around it. */
  const finalSize = () => local.size ?? (shouldUseContext ? buttonGroupContext?.size : undefined);
  /** The colour of the button: its own, else the one of the group around it. */
  const finalVariant = () => local.variant ?? (shouldUseContext ? buttonGroupContext?.variant : undefined);
  /** Whether the button is disabled: by itself, else by the group around it. */
  const finalIsDisabled = () =>
    local.isDisabled ?? (shouldUseContext ? buttonGroupContext?.isDisabled : undefined);
  /** Whether the button takes the whole width: by itself, else by the group around it. */
  const finalFullWidth = () =>
    local.fullWidth ?? (shouldUseContext ? buttonGroupContext?.fullWidth : undefined);

  // The build did not know of a group, which may ask for another class.
  const staticClass =
    typeof local[CLASS_PROP] === "string" && !(buttonGroupContext && Object.keys(buttonGroupContext).length)
      ? local[CLASS_PROP]
      : null;
  /** Our class for the look of the button, without the one of the app. */
  const styles = () =>
    staticClass ??
    buttonVariants({
      fullWidth: finalFullWidth(),
      isIconOnly: local.isIconOnly,
      size: finalSize(),
      variant: finalVariant(),
    });

  const liveGroup = buttonGroupContext !== undefined && hasLiveProp(buttonGroupContext, GROUP_STYLE_PROPS);
  const cls =
    liveGroup || hasLiveProp(props, STYLE_PROPS)
      ? (renderProps: ButtonRenderProps) => {
          const c = composeTwRenderProps(local.class as never, styles()) as
            string | ((v: ButtonRenderProps) => string);
          return typeof c === "function" ? c(renderProps) : c;
        }
      : composeTwRenderProps(local.class as never, styles());
  /**
   * Whether the button is disabled now. The prop may itself hold a function
   * (`isDisabled={nav.isNextDisabled}`): not called, it would count as true.
   */
  const liveIsDisabled = (): boolean | undefined => {
    const value = finalIsDisabled() as boolean | (() => boolean) | undefined;
    return typeof value === "function" ? value() : value;
  };
  const isDisabled =
    hasLiveProp(props, ["isDisabled"]) ||
    (buttonGroupContext !== undefined && hasLiveProp(buttonGroupContext, ["isDisabled"]))
      ? liveIsDisabled
      : finalIsDisabled();

  // The store of a form knows whether it is being sent, so its submit button needs no `isPending`.
  const fields = useContext(FormFieldsContext);
  const pending =
    fields && rest.type === "submit" && rest.isPending === undefined
      ? { isPending: fields.submitting }
      : undefined;
  // Nothing to react to and nothing around that adds it: a plain `<button>` that ships no code.
  if (!fields && !(buttonGroupContext && Object.keys(buttonGroupContext).length) && inertButton(props))
    return <button {...inertAttrs(props, "button", cls as string)}>{local.children as never}</button>;

  return (
    <ButtonPrimitive
      class={cls}
      data-radius={local.radius}
      data-slot="button"
      isDisabled={isDisabled as never}
      slot={local.slot}
      style={local.style}
      {...rest}
      {...pending}
    >
      {local.children}
    </ButtonPrimitive>
  );
};

export { ButtonRoot };

export type { ButtonRootProps };
