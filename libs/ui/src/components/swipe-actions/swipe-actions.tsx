// SwipeActions: a list row that slides aside and shows actions. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachSwipeActions` of `@rivetjs/cdk/swipe-actions`; this file is markup and labels.
// - The server renders the closed row with its actions, so they are there for a keyboard and a screen reader. Nothing runs before
//   the first press or focus.
import { attachSwipeActions } from "@rivetjs/cdk/swipe-actions";
import type { SwipeActionsController, SwipeSide } from "@rivetjs/cdk/swipe-actions";
import { createContext, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { swipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";
import type { SwipeActionsVariants } from "../../../styles/src/components/swipe-actions/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = swipeActionsVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onProgress"> & { class?: string; children?: Content };

const SwipeActionsContext = createContext<{ swipe?: () => SwipeActionsController | undefined }>({});

/* -------------------------------------------------------------------------------------------------
 * SwipeActions Root
 * -----------------------------------------------------------------------------------------------*/
interface SwipeActionsRootProps extends DivProps {
  /** `SwipeActions.Start`, `SwipeActions.End` (one or both) and `SwipeActions.Content`. */
  children?: Content;
  /** The row does not move. The actions stay reachable by keyboard. */
  isDisabled?: boolean;
  /**
   * A long swipe runs the outer action: the first of `Start`, the last of `End`.
   *
   * @default true
   */
  allowsFullSwipe?: boolean;
  /** No vibration at the mark of the long swipe. */
  isSilent?: boolean;
  /** Called with the side that opened, or `null` when the row closed. */
  onOpenChange?: (side: SwipeSide | null) => void;
  /**
   * Called while the row moves: `0` closed, `1` the start side open, `-1` the end side open. The same number is in
   * `--swipe-progress` on the row then. Read once.
   */
  onProgress?: (progress: number) => void;
}

const SwipeActionsRoot = (props: SwipeActionsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["allowsFullSwipe", "children", "class", "isDisabled", "isSilent", "onOpenChange", "onProgress"]);
  const row = createRef<HTMLDivElement>();
  let swipe: SwipeActionsController | undefined;
  const attach = (): SwipeActionsController | undefined =>
    untrack(() => {
      const element = row();
      if (!element) return undefined;
      return (swipe ??= attachSwipeActions(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get allowsFullSwipe() {
          return untrack(() => local.allowsFullSwipe);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onOpenChange: (side) => local.onOpenChange?.(side),
        onProgress: local.onProgress ? (progress) => local.onProgress?.(progress) : undefined,
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => swipe?.destroy());
  return (
    <div
      {...rest}
      ref={row}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="swipe-actions"
      data-swipe-actions=""
      onPointerDown={(event) => attach()?.press(event)}
      onFocusIn={(event) => attach()?.focus(event)}
      onKeyDown={(event) => attach()?.key(event)}
    >
      <Provider token={SwipeActionsContext} value={{ swipe: attach }}>
        {local.children}
      </Provider>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SwipeActions Start / End
 * -----------------------------------------------------------------------------------------------*/
interface SwipeActionsSideProps extends DivProps {}

const SwipeActionsStart = (props: SwipeActionsSideProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.side, local.class)} data-slot="swipe-actions-start" data-swipe-side="start">
      {local.children}
    </div>
  );
};

const SwipeActionsEnd = (props: SwipeActionsSideProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.side, local.class)} data-slot="swipe-actions-end" data-swipe-side="end">
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SwipeActions Action
 * -----------------------------------------------------------------------------------------------*/
interface SwipeActionsActionProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "onClick" | "disabled"> {
  class?: string;
  /** One short word. In a list, say in `aria-label` which row it is about: "Archive Nora Berg". */
  children?: Content;
  icon?: Content;
  /** @default "default" */
  color?: SwipeActionsVariants["color"];
  /**
   * The action takes the row away. It slides out, the rows below close the gap, then `onAction` is called: remove the row from your
   * data there. A row that is still in the list after that comes back.
   */
  isDismissing?: boolean;
  isDisabled?: boolean;
  /** Called on a press, and at the end of a long swipe for the outer action. */
  onAction?: () => void;
}

const SwipeActionsAction = (props: SwipeActionsActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color", "icon", "isDisabled", "isDismissing", "onAction"]);
  const context = useContext(SwipeActionsContext);
  const press = (action: HTMLElement): void => {
    const run = () => local.onAction?.();
    const swipe = context.swipe?.();
    if (swipe) swipe.act(action, run, { isDismissing: local.isDismissing });
    else run();
  };
  return (
    <button
      type="button"
      {...rest}
      class={swipeActionsVariants({ color: local.color }).action({ class: local.class })}
      data-slot="swipe-actions-action"
      data-swipe-action=""
      disabled={local.isDisabled}
      onClick={(event) => press(event.currentTarget)}
    >
      <span class={SLOTS.actionLabel()} data-slot="swipe-actions-action-label" data-swipe-action-label="">
        {local.icon}
        {local.children}
      </span>
    </button>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SwipeActions Content
 * -----------------------------------------------------------------------------------------------*/
interface SwipeActionsContentProps extends DivProps {}

const SwipeActionsContent = (props: SwipeActionsContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.content, local.class)} data-slot="swipe-actions-content" data-swipe-content="">
      {local.children}
    </div>
  );
};

export { SwipeActionsRoot, SwipeActionsStart, SwipeActionsEnd, SwipeActionsAction, SwipeActionsContent };
export type { SwipeActionsRootProps, SwipeActionsSideProps, SwipeActionsActionProps, SwipeActionsContentProps };
