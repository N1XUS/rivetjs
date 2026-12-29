// Ported from HeroUI v3.2.6 packages/react/src/components/toggle-button-group/toggle-button-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { slottedContext } from "@rivetjs/cdk/slots";
import {
  ToggleButtonGroupContext as CdkToggleButtonGroupContext,
  ToggleButtonGroup as ToggleButtonGroupPrimitive,
} from "@rivetjs/cdk/toggle-button-group";
import type {
  ToggleButtonGroupProps as ToggleButtonGroupPrimitiveProps,
  ToggleButtonGroupRenderProps,
} from "@rivetjs/cdk/toggle-button-group";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ToggleButtonVariants } from "../../../styles/src/components/toggle-button/index.ts";
import type { ToggleButtonGroupVariants } from "../../../styles/src/components/toggle-button-group/index.ts";
import { toggleButtonGroupVariants } from "../../../styles/src/components/toggle-button-group/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

import { TOGGLE_BUTTON_GROUP_CHILD, ToggleButtonGroupContext } from "./toggle-button-group-context.ts";
import { moveToggles } from "./toggle-button-group-motion.ts";

/** Whether the buttons stand side by side or one under the other. */
type Orientation = "horizontal" | "vertical";
/** The functions that give the class of each part. */
type ToggleButtonGroupSlots = ReturnType<typeof toggleButtonGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, ToggleButtonGroupSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (
  fullWidth: boolean | undefined,
  isDetached: boolean,
  orientation: Orientation,
): ToggleButtonGroupSlots =>
  (SLOTS[`${!!fullWidth}|${isDetached}|${orientation}`] ??= toggleButtonGroupVariants({
    fullWidth,
    isDetached,
    orientation,
  }));

/**
 * Gives a part its classes, or `undefined` when it stands outside of a `ToggleButtonGroup`, which always sets
 * `orientation`.
 */
const slotsOf = (context: ToggleButtonGroupContext): ToggleButtonGroupSlots | undefined =>
  context.orientation === undefined
    ? undefined
    : slotsFor(context.fullWidth, !!context.isDetached, context.orientation);

/** Props of the whole group: how its buttons stand, which are pressed, and what happens on a change. */
interface ToggleButtonGroupRootProps extends ToggleButtonGroupPrimitiveProps, ToggleButtonGroupVariants {
  /** The size of all buttons in the group. A button with a `size` of its own keeps it. */
  size?: ToggleButtonVariants["size"];
  /** The buttons stand apart with gaps between them, not joined into one bar. @default false */
  isDetached?: boolean;
  /**
   * What is chosen moves: with one choice a mark glides to the new button, with several neighbours are one
   * shape that grows and parts. `false`: the buttons change where they are.
   *
   * @default true
   */
  isAnimated?: boolean;
  /** The `ToggleButton`s of the group, each with an `id`. */
  children?: Content;
}

/** The props that the buttons and separators inside need to know. */
const CONTEXT_PROPS = ["size", "isDisabled", "fullWidth", "isDetached", "orientation"] as const;
/** The props that change the class of the group. */
const STYLE_PROPS = ["class", "fullWidth", "isDetached", "orientation"] as const;

/** The whole group. It keeps which buttons are pressed, one or several, and moves the focus by arrow keys. */
const ToggleButtonGroupRoot = (props: ToggleButtonGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "fullWidth",
    "isAnimated",
    "isDetached",
    "isDisabled",
    "orientation",
    "size",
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
  /** Whether the buttons stand apart. */
  const isDetached = (): boolean => local.isDetached ?? false;

  // Getters only when a prop is live, so the buttons of a plain group take plain values.
  const contextValue: ToggleButtonGroupContext = hasLiveProp(props, CONTEXT_PROPS)
    ? {
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get size() {
          return local.size;
        },
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get isDisabled() {
          return local.isDisabled;
        },
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the buttons when asked, so a live prop changes them in place. */
        get isDetached() {
          return isDetached();
        },
        /** Read by the separators when asked, so a live prop changes them in place. */
        get orientation() {
          return orientation();
        },
      }
    : {
        size: local.size,
        isDisabled: local.isDisabled,
        fullWidth: local.fullWidth,
        isDetached: isDetached(),
        orientation: orientation(),
      };

  // A constant of the body, not inline: the build can send only such a function with a page from the server.
  /** The class of the group, ours and the app's together. */
  const classOf = (): string | ((values: ToggleButtonGroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.fullWidth, isDetached(), orientation()).base());
  const cls = hasLiveProp(props, STYLE_PROPS)
    ? (values: ToggleButtonGroupRenderProps) => renderClass(classOf(), values)
    : classOf();

  /** Whether what is chosen moves to its new button. */
  const isAnimated = () => local.isAnimated !== false;
  const motion = moveToggles({
    get isDisabled() {
      return !isAnimated();
    },
    get isDetached() {
      return isDetached();
    },
  });
  /** The group with its buttons, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <ToggleButtonGroupPrimitive
      class={cls}
      data-slot="toggle-button-group"
      data-toggle-motion={isAnimated() ? "" : undefined}
      isDisabled={local.isDisabled}
      motion={motion}
      orientation={orientation()}
      {...rest}
    >
      {local.children}
    </ToggleButtonGroupPrimitive>
  );

  return (
    <Provider token={ToggleButtonGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of our own for the line between two buttons. */
interface ToggleButtonGroupSeparatorProps<
  E extends keyof JSX.IntrinsicElements = "span",
> extends DOMRenderProps<E, undefined> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the line, together with everything a `span` takes. */
type ToggleButtonGroupSeparatorSpanProps = ToggleButtonGroupSeparatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof ToggleButtonGroupSeparatorProps>;

/** The thin line between two buttons of a joined group. It stands first inside of the second one. */
const ToggleButtonGroupSeparator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: ToggleButtonGroupSeparatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ToggleButtonGroupSeparatorSpanProps, ["class"]);
  const context = useContext(ToggleButtonGroupContext);

  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.separator, local.class)}
      data-slot="toggle-button-group-separator"
      {...rest}
    />
  );
};

export {
  ToggleButtonGroupRoot,
  ToggleButtonGroupSeparator,
  ToggleButtonGroupContext,
  TOGGLE_BUTTON_GROUP_CHILD,
};

export type {
  ToggleButtonGroupRootProps,
  ToggleButtonGroupSeparatorProps,
  ToggleButtonGroupSeparatorSpanProps,
};
