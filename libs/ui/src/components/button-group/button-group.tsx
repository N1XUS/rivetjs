// Ported from HeroUI v3.2.6 packages/react/src/components/button-group/button-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Group } from "@rivetjs/cdk/group";
import type { GroupProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { slottedContext } from "@rivetjs/cdk/slots";
import { ToggleButtonGroupContext as CdkToggleButtonGroupContext } from "@rivetjs/cdk/toggle-button-group";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ButtonVariants } from "../../../styles/src/components/button/index.ts";
import type { ButtonGroupVariants } from "../../../styles/src/components/button-group/index.ts";
import { buttonGroupVariants } from "../../../styles/src/components/button-group/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

import { BUTTON_GROUP_CHILD, ButtonGroupContext } from "./button-group-context.ts";

/** Whether the buttons stand side by side or one under the other. */
type Orientation = "horizontal" | "vertical";
/** The functions that give the class of each part. */
type ButtonGroupSlots = ReturnType<typeof buttonGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, ButtonGroupSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (fullWidth: boolean | undefined, orientation: Orientation): ButtonGroupSlots =>
  (SLOTS[`${!!fullWidth}|${orientation}`] ??= buttonGroupVariants({ fullWidth, orientation }));

/**
 * Gives a part its classes, or `undefined` when it stands outside of a `ButtonGroup`, which always sets
 * `orientation`.
 */
const slotsOf = (context: ButtonGroupContext): ButtonGroupSlots | undefined =>
  context.orientation === undefined ? undefined : slotsFor(context.fullWidth, context.orientation);

/** Props of the whole group: how its buttons stand and look, and whether they can be pressed. */
interface ButtonGroupRootProps
  extends Omit<GroupProps, "isDisabled">, Pick<ButtonVariants, "size" | "variant">, ButtonGroupVariants {
  /** No button of the group can be pressed, except one with an `isDisabled` of its own. @default false */
  isDisabled?: boolean;
  /** Whether the buttons stand side by side or one under the other. @default "horizontal" */
  orientation?: Orientation;
  /** The `Button`s of the group. They also hear of the group when they stand deeper inside. */
  children?: Content;
}

/** The props that the buttons and separators inside need to know. */
const CONTEXT_PROPS = ["size", "variant", "isDisabled", "fullWidth", "orientation"] as const;
/** The props that change the class of the group. */
const STYLE_PROPS = ["class", "fullWidth", "orientation"] as const;

/** The whole group. Its buttons take size, look and width from it, and each keeps its own place for Tab. */
const ButtonGroupRoot = (props: ButtonGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "fullWidth",
    "isDisabled",
    "orientation",
    "size",
    "variant",
  ]);
  const racContext = slottedContext(CdkToggleButtonGroupContext) as
    | {
        /** The direction that a part around this group asks for. */
        orientation?: Orientation;
      }
    | null
    | undefined;
  /** The direction of the group: its own, else the one a part around it asks for, else side by side. */
  const orientation = (): Orientation => local.orientation ?? racContext?.orientation ?? "horizontal";

  // Getters only when a prop is live, so the buttons of a plain group take plain values.
  const context: ButtonGroupContext = hasLiveProp(props, CONTEXT_PROPS)
    ? {
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get size() {
          return local.size;
        },
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get isDisabled() {
          return local.isDisabled;
        },
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the separators when asked, so a live prop changes them in place. */
        get orientation() {
          return orientation();
        },
      }
    : {
        size: local.size,
        variant: local.variant,
        isDisabled: local.isDisabled,
        fullWidth: local.fullWidth,
        orientation: orientation(),
      };

  // Written here, not `accessorIfLive`: the build can send only such a function with a page from the server.
  const isDisabled = hasLiveProp(props, ["isDisabled"])
    ? () => {
        const value = local.isDisabled as boolean | (() => boolean) | undefined;
        return typeof value === "function" ? value() : value;
      }
    : local.isDisabled;

  // A constant of the body, not inline: the build can send only such a function with a page from the server.
  /** The class of the group, ours and the app's together. */
  const classOf = (): string | ((values: GroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.fullWidth, orientation()).base());
  const cls = hasLiveProp(props, STYLE_PROPS)
    ? (values: GroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  /** The group with its buttons, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <Group class={cls} data-slot="button-group" isDisabled={isDisabled as never} {...rest}>
      {local.children}
    </Group>
  );

  return (
    <Provider token={ButtonGroupContext} value={context}>
      {content()}
    </Provider>
  );
};

/** Props of our own for the line between two buttons. */
interface ButtonGroupSeparatorProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** As a rule nothing: the separator is a line drawn by styles. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the line, together with everything a `span` takes. */
type ButtonGroupSeparatorSpanProps = ButtonGroupSeparatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof ButtonGroupSeparatorProps>;

/** The thin line between two buttons of the group. It stands first inside of the second one. */
const ButtonGroupSeparator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: ButtonGroupSeparatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ButtonGroupSeparatorSpanProps, ["class"]);
  const context = useContext(ButtonGroupContext);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.separator, local.class)}
      data-slot="button-group-separator"
      {...rest}
    />
  );
};

export { ButtonGroupRoot, ButtonGroupSeparator, ButtonGroupContext, BUTTON_GROUP_CHILD };

export type { ButtonGroupRootProps, ButtonGroupSeparatorProps, ButtonGroupSeparatorSpanProps };
