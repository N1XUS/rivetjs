import { attachSwipeActions } from "@rivetjs/cdk/swipe-actions";
import type { SwipeActionsController, SwipeSide } from "@rivetjs/cdk/swipe-actions";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { swipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";
import type { SwipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { inside } from "../../utils/inside.ts";

const SLOTS = swipeActionsVariants();

/** Props of the parts that are drawn as a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "onProgress"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Which side of the row is open, and the ways to open and close it. `useSwipeActions()` returns it. */
interface SwipeActionsState {
  /** The side whose actions are shown, `null` while the row is closed. */
  side: () => SwipeSide | null;
  /** Slides the row aside and shows the actions of one side. */
  open: (side: SwipeSide) => void;
  /** Slides the row back over its actions. */
  close: () => void;
}
/** What the row shares with the parts inside. */
interface SwipeActionsContextValue {
  /** The code behind the finger, made when it is first needed. `undefined` before the row is there. */
  attach: () => SwipeActionsController | undefined;
  /** Which side is open, made for the first part that asks. */
  state: () => SwipeActionsState;
}

/** Connects the row with its actions and your own parts. */
const SwipeActionsContext = createContext<SwipeActionsContextValue | undefined>(undefined);
/** Which side is open, and the ways to open and close it, for your own parts inside a row. */
const useSwipeActions = (): SwipeActionsState => {
  const context = inside(useContext(SwipeActionsContext), "useSwipeActions()", "SwipeActions");
  return context.state();
};

/** Props of a row that slides aside. */
interface SwipeActionsRootProps extends DivProps {
  /** `SwipeActions.Start`, `SwipeActions.End` (one or both) and `SwipeActions.Content`. */
  children?: Content;
  /** Keeps the row in its place under a finger. The actions stay reachable by keyboard. */
  isDisabled?: boolean;
  /**
   * A long swipe runs the outer action: the first of `Start`, the last of `End`.
   *
   * @default true
   */
  allowsFullSwipe?: boolean;
  /** Turns off the vibration at the mark of the long swipe. */
  isSilent?: boolean;
  /** Called with the side that opened, or `null` when the row closed. */
  onOpenChange?: (side: SwipeSide | null) => void;
  /**
   * Called while the row moves: `0` closed, `1` the start side open, `-1` the end side open. The same number is in
   * `--swipe-progress` on the row then. Read once.
   */
  onProgress?: (progress: number) => void;
}

/** A row of a list that slides aside and shows actions behind it. A long swipe runs the outer one. */
const SwipeActionsRoot = (props: SwipeActionsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "allowsFullSwipe",
    "children",
    "class",
    "isDisabled",
    "isSilent",
    "onFocusIn",
    "onKeyDown",
    "onOpenChange",
    "onPointerDown",
    "onProgress",
    "ref",
  ]);
  const row = createRef<HTMLDivElement>();
  /** Made for the first `useSwipeActions()`: a list has many rows, and most do not ask. */
  let side: Signal<SwipeSide | null> | undefined;
  let swipe: SwipeActionsController | undefined;
  /** The code behind the finger, made when it is first needed. */
  const attach = (): SwipeActionsController | undefined =>
    untrack(() => {
      const element = row();
      if (!element) return undefined;
      return (swipe ??= attachSwipeActions(element, {
        /** Read at each use, so that a later change counts. */
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        /** Read at each use, so that a later change counts. */
        get allowsFullSwipe() {
          return untrack(() => local.allowsFullSwipe);
        },
        /** Read at each use, so that a later change counts. */
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        /** Tells the parts that asked for the side, then the app. */
        onOpenChange(next) {
          side?.set(next);
          local.onOpenChange?.(next);
        },
        onProgress: local.onProgress ? (progress) => local.onProgress?.(progress) : undefined,
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => swipe?.destroy());
  const context: SwipeActionsContextValue = {
    attach,
    /** The first part that asks makes the signal of the side. */
    state: () => ({
      side: (side ??= signal<SwipeSide | null>(swipe?.side ?? null)),
      /** Slides the row aside, also before the first touch. */
      open: (to) => attach()?.open(to),
      /** Slides the row back, if it was ever moved. */
      close: () => swipe?.close(),
    }),
  };
  return (
    <div
      data-slot="swipe-actions"
      {...rest}
      ref={(element) => {
        (row as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-swipe-actions=""
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        attach()?.press(event);
      }}
      onFocusIn={(event) => {
        appFirst(local.onFocusIn, event);
        attach()?.focus(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
    >
      <Provider token={SwipeActionsContext} value={context}>
        {local.children}
      </Provider>
    </div>
  );
};

/** Props of the actions of one side. */
interface SwipeActionsSideProps extends DivProps {}

/**
 * The actions at the start of the row, on the left where people read from left to right. Without it the row
 * does not move that way.
 */
const SwipeActionsStart = (props: SwipeActionsSideProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="swipe-actions-start"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.side, local.class)}
      data-swipe-side="start"
    >
      {local.children}
    </div>
  );
};

/**
 * The actions at the end of the row, on the right where people read from left to right. Without it the row
 * does not move that way.
 */
const SwipeActionsEnd = (props: SwipeActionsSideProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="swipe-actions-end"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.side, local.class)}
      data-swipe-side="end"
    >
      {local.children}
    </div>
  );
};

/** Props of one action behind the row. */
interface SwipeActionsActionProps extends Omit<
  JSX.IntrinsicElements["button"],
  "class" | "children" | "disabled" | "render"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** One short word. In a list, say in `aria-label` which row it is about: "Archive Nora Berg". */
  children?: Content;
  /** An icon that is drawn above the word. */
  icon?: Content;
  /** Background and text of the action, such as `danger` for one that deletes. @default "default" */
  color?: SwipeActionsVariants["color"];
  /**
   * The action takes the row away. It slides out, the rows below close the gap, then `onAction` is called: remove the row from your
   * data there. A row that is still in the list after that comes back.
   */
  isDismissing?: boolean;
  /** Keeps the action from running, also at the end of a long swipe. */
  isDisabled?: boolean;
  /** Called on a press, and at the end of a long swipe for the outer action. `preventDefault()` in `onClick` keeps it from running. */
  onAction?: () => void;
  /** An element of your own, such as a link: spread the props it gets. */
  render?: DOMRenderProps<"button", undefined>["render"];
}

/** One action behind the row, a button with a short word. A press runs it and closes the row. */
const SwipeActionsAction = (props: SwipeActionsActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "color",
    "icon",
    "isDisabled",
    "isDismissing",
    "onAction",
    "onClick",
    "ref",
    "render",
  ]);
  const context = useContext(SwipeActionsContext);
  /** Runs the action, unless it is disabled or the app refused the click. */
  const click = (event: MouseEvent): void => {
    // A link has no `disabled`.
    if (local.isDisabled) return event.preventDefault();
    if (!appFirst(local.onClick, event)) return;
    /** Calls the app. The row says when, as it may have to leave first. */
    const run = () => local.onAction?.();
    const swipe = context?.attach();
    if (swipe) swipe.act(event.currentTarget as HTMLElement, run, { isDismissing: local.isDismissing });
    else run();
  };
  /** Icon and word, for our button and for an element of the app. */
  const content = (): Content => (
    <span class={SLOTS.actionLabel()} data-slot="swipe-actions-action-label" data-swipe-action-label="">
      {local.icon}
      {local.children}
    </span>
  );
  /** The class of the action, ours and the app's together. */
  const classOf = (): string => swipeActionsVariants({ color: local.color }).action({ class: local.class });
  if (local.render) {
    return local.render(
      {
        "data-slot": "swipe-actions-action",
        ...rest,
        ref: local.ref,
        class: classOf,
        "data-swipe-action": "",
        "aria-disabled": () => (local.isDisabled ? "true" : undefined),
        onClick: click,
        children: content,
      },
      undefined,
    );
  }
  return (
    <button
      type="button"
      data-slot="swipe-actions-action"
      {...rest}
      ref={local.ref}
      class={classOf()}
      data-swipe-action=""
      disabled={local.isDisabled}
      onClick={click}
    >
      {content()}
    </button>
  );
};

/** Props of what is seen on the closed row. */
interface SwipeActionsContentProps extends DivProps {}

/**
 * What is seen on the closed row and moves with the finger. It covers the actions, so it needs a background
 * you cannot see through.
 */
const SwipeActionsContent = (props: SwipeActionsContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="swipe-actions-content"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.content, local.class)}
      data-swipe-content=""
    >
      {local.children}
    </div>
  );
};

export {
  SwipeActionsRoot,
  SwipeActionsStart,
  SwipeActionsEnd,
  SwipeActionsAction,
  SwipeActionsContent,
  useSwipeActions,
};
export type {
  SwipeActionsRootProps,
  SwipeActionsSideProps,
  SwipeActionsActionProps,
  SwipeActionsContentProps,
  SwipeActionsState,
};
