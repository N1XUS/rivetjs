import { ButtonRoot } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { resumedId } from "@rivetjs/cdk/id";
import { closeMorph, createMorphState, openMorph, syncMorph, toggleMorph } from "@rivetjs/cdk/morph";
import type { MorphDirection, MorphMotionOptions, MorphState, MorphStateProps } from "@rivetjs/cdk/morph";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { MorphVariants } from "../../../styles/src/components/morph/index.ts";
import { morphVariants } from "../../../styles/src/components/morph/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

/** What the morph shares with the parts inside. */
interface MorphContext {
  /** Set inside of a `Morph`: parts outside of one take only the classes of the app. */
  inMorph?: true;
  /** Whether the panel is open, and the functions of the app that follow it. */
  state?: MorphState;
  /** Id of the root, from which the panel gets its own and `useMorph()` finds the root. */
  id?: string;
  /** The side to which the panel grows. */
  direction?: MorphDirection;
  /** `primary` turns light and dark around, `secondary` looks like the page. */
  variant?: MorphVariants["variant"];
  /** How the motion of the app differs from ours. */
  motion?: MorphMotionOptions;
}

/** Connects the morph with the parts inside. */
const MorphContext = createContext<MorphContext>({});

/** The functions that give the class of each part. */
type MorphSlots = ReturnType<typeof morphVariants>;

/** The classes that were already made, by direction and variant. */
const SLOTS: Record<string, MorphSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (
  direction: MorphDirection = "top",
  variant: MorphVariants["variant"] = "primary",
): MorphSlots => (SLOTS[`${direction}|${variant}`] ??= morphVariants({ direction, variant }));
/** The classes for a part, `undefined` outside of a `Morph`. */
const slotsOf = (context: MorphContext): MorphSlots | undefined =>
  context.inMorph ? slotsFor(context.direction, context.variant) : undefined;

/** Whether the pill grows into the panel or jumps, or an object that tunes how it grows. */
type MorphAnimation = boolean | "disabled" | "disable-all" | MorphMotionOptions;

/** Props of the pill that grows into a panel. */
interface MorphRootProps
  extends
    MorphStateProps,
    Omit<JSX.IntrinsicElements["div"], "children" | "class">,
    Omit<MorphVariants, "direction"> {
  /** The side to which the panel grows. The opposite side stays where the pill is. @default "top" */
  direction?: MorphDirection;
  /**
   * `false`, `"disabled"` and `"disable-all"` jump between pill and panel. An object tunes the motion with
   * `duration` and `friction`.
   */
  animation?: MorphAnimation;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The pill and what it grows into: `Morph.CollapsedContent` and `Morph.ExpandedContent`. */
  children?: Content;
}

/**
 * A pill that grows into a panel where it stands. The page around does not move: the room it takes is that of
 * the pill.
 */
const MorphRoot = (props: MorphRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "direction",
    "variant",
    "animation",
    "isOpen",
    "defaultOpen",
    "onOpenChange",
    "isDisabled",
    "id",
  ]);
  const state = createMorphState({
    isOpen: local.isOpen,
    defaultOpen: local.defaultOpen,
    onOpenChange: local.onOpenChange,
    isDisabled: local.isDisabled,
  });
  const id = local.id ?? resumedId();
  const direction = local.direction ?? "top";
  const variant = local.variant ?? "primary";
  const animation = local.animation;
  const disabled = animation === false || animation === "disabled" || animation === "disable-all";
  const motion: MorphMotionOptions | undefined =
    typeof animation === "object"
      ? { duration: animation.duration, friction: animation.friction }
      : undefined;
  const value: MorphContext = { inMorph: true, state, id, direction, variant, motion };
  const initiallyOpen = untrack(state.open.value) === true;
  const rootRef = createRef<HTMLDivElement>();

  // The app may open or close it without a press of ours. Our own handlers already did their work.
  if (local.isOpen !== undefined)
    clientEffect(() => {
      const open = state.open.value() === true;
      const root = rootRef();
      if (root) syncMorph(state, root, open, motion);
    });

  return (
    <Provider token={MorphContext} value={value}>
      <div
        ref={rootRef}
        id={id}
        class={slotsFor(direction, variant).base({ class: local.class })}
        data-slot="morph"
        data-morph-root=""
        data-direction={direction}
        data-open={initiallyOpen ? "" : undefined}
        data-disabled={state.isDisabled ? "true" : undefined}
        data-animation={disabled ? "disabled" : undefined}
        preload="visible"
        {...rest}
      >
        {local.children}
      </div>
    </Provider>
  );
};

/** Props of the content that is seen while it is closed. */
interface MorphCollapsedContentProps extends Omit<JSX.IntrinsicElements["div"], "children" | "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the pill says, mostly with a `Morph.Trigger` in it. */
  children?: Content;
}

/** What is seen while it is closed. A press anywhere on it opens the panel. */
const MorphCollapsedContent = (props: MorphCollapsedContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const context = useContext(MorphContext);
  const state = context.state;
  const motion = context.motion;
  const initiallyOpen = state ? untrack(state.open.value) === true : false;
  return (
    // `rest` first: what we manage wins, and an `onClick` of the app runs before it opens.
    <div
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.collapsed, local.class)}
      data-slot="morph-collapsed"
      data-morph-collapsed=""
      inert={initiallyOpen ? true : undefined}
      onClick={(e: MouseEvent) => {
        (local.onClick as ((e: MouseEvent) => void) | undefined)?.(e);
        if (state) openMorph(state, e.currentTarget as Element, motion);
      }}
    >
      {local.children}
    </div>
  );
};

/** Props of the panel that is seen while it is open. */
interface MorphExpandedContentProps extends Omit<JSX.IntrinsicElements["div"], "children" | "class"> {
  /** Name of the panel for screen readers, for which it is a dialog. */
  "aria-label"?: string;
  /** Added to our classes of the panel. Set its width here, such as `w-80`. */
  class?: string;
  /** Added to our classes of the surface around the panel, the one that changes its size and corners. */
  surfaceClass?: string;
  /** What stands in the panel, mostly with a `Morph.Close` in it. */
  children?: Content;
}

/** The panel that is seen while it is open. It takes the focus and closes by Escape or a press outside. */
const MorphExpandedContent = (props: MorphExpandedContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "surfaceClass"]);
  const context = useContext(MorphContext);
  const slots = slotsOf(context);
  const initiallyOpen = context.state ? untrack(context.state.open.value) === true : false;
  return (
    <div
      class={composeSlotClassName(slots?.surface, local.surfaceClass)}
      data-slot="morph-surface"
      data-morph-surface=""
    >
      <div
        {...rest}
        id={
          context.id
            ? `${context.id}-panel`
            : (
                rest as {
                  /** An id of the app, for a panel that stands outside of a morph. */
                  id?: string;
                }
              ).id
        }
        class={composeSlotClassName(slots?.expanded, local.class)}
        data-slot="morph-expanded"
        data-morph-expanded=""
        role="dialog"
        tabIndex={-1}
        inert={initiallyOpen ? undefined : true}
      >
        {local.children}
      </div>
    </div>
  );
};

/** Props of the button in the pill. */
interface MorphTriggerProps extends Omit<JSX.IntrinsicElements["button"], "children" | "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the button says, such as "View". */
  children?: Content;
}

/** The button in the pill, the way in for a keyboard. The focus comes back to it when the panel closes. */
const MorphTrigger = (props: MorphTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(MorphContext);
  const initiallyOpen = context.state ? untrack(context.state.open.value) === true : false;
  return (
    <button
      type="button"
      class={composeSlotClassName(slotsOf(context)?.trigger, local.class)}
      data-slot="morph-trigger"
      data-morph-trigger=""
      aria-expanded={initiallyOpen ? "true" : "false"}
      aria-controls={context.id ? `${context.id}-panel` : undefined}
      disabled={context.state?.isDisabled ? true : undefined}
      {...rest}
    >
      {local.children}
    </button>
  );
};

/** Props of the button in the panel that closes it. */
type MorphCloseProps = ButtonRootProps;

/** A button in the panel that closes it. An `onPress` of yours runs right after. */
const MorphClose = (props: MorphCloseProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["onPress", "class"]);
  const context = useContext(MorphContext);
  const state = context.state;
  const motion = context.motion;
  const onPress = local.onPress;
  return (
    <ButtonRoot
      data-slot="morph-close"
      class={composeSlotClassName(slotsOf(context)?.close, local.class as string | undefined) as never}
      {...(rest as object)}
      onPress={(e) => {
        if (state) closeMorph(state, e.target, motion);
        onPress?.(e);
      }}
    />
  );
};

/** What `useMorph()` returns, for a component of yours in the pill or the panel. */
interface UseMorphReturn {
  /** Whether the panel is open. Whatever reads it follows it. */
  isOpen: () => boolean;
  /** Opens the panel, as a press on the pill does. */
  open: () => void;
  /** Closes the panel, as Escape does. */
  close: () => void;
  /** Opens the panel when it is closed, and closes it otherwise. */
  toggle: () => void;
}

/** Whether the panel is open, and the ways there and back. Outside of a `Morph` it is closed and stays so. */
function useMorph(): UseMorphReturn {
  const context = useContext(MorphContext);
  const state = context.state;
  const id = context.id;
  const motion = context.motion;
  return {
    /** Whether the panel is open, `false` outside of a morph. */
    isOpen: () => (state ? state.open.value() === true : false),
    /** Opens the panel of the root with our id. */
    open: () => {
      if (state) openMorph(state, id ? document.getElementById(id) : null, motion);
    },
    /** Closes the panel of the root with our id. */
    close: () => {
      if (state) closeMorph(state, id ? document.getElementById(id) : null, motion);
    },
    /** Opens or closes the panel of the root with our id. */
    toggle: () => {
      if (state) toggleMorph(state, id ? document.getElementById(id) : null, motion);
    },
  };
}

export {
  MorphRoot,
  MorphCollapsedContent,
  MorphExpandedContent,
  MorphTrigger,
  MorphClose,
  MorphContext,
  useMorph,
};
export type {
  MorphRootProps,
  MorphCollapsedContentProps,
  MorphExpandedContentProps,
  MorphTriggerProps,
  MorphCloseProps,
  MorphAnimation,
  UseMorphReturn,
  MorphDirection,
};
