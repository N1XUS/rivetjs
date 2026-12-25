// SwipeBack: a page that follows the finger back. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachSwipeBack` of `@rivetjs/cdk/swipe-back`; this file is markup and names. After the first press the cdk owns
//   `data-open` and `inert`; the server renders them from the first value.
// - It knows no router: `onBack` says that the page has left, and may return a promise that settles when the app shows the next one.
import { controllable } from "@rivetjs/cdk/interactions";
import { attachSwipeBack } from "@rivetjs/cdk/swipe-back";
import type { SwipeBackController } from "@rivetjs/cdk/swipe-back";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronLeft } from "lucide";

import { swipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";
import type { SwipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";

const SLOTS = swipeBackVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onProgress"> & { class?: string; children?: Content };

const SwipeBackContext = createContext<{ isOpen?: boolean; swipe?: () => SwipeBackController | undefined }>({});

/* -------------------------------------------------------------------------------------------------
 * SwipeBack Root
 * -----------------------------------------------------------------------------------------------*/
interface SwipeBackRootProps extends DivProps {
  /** `SwipeBack.Under` (optional) and `SwipeBack.Page`. */
  children?: Content;
  /**
   * Is the page shown? Going back asks you to turn it off in `onBack`; a page that stays on comes back. Leave it out when the page is
   * always there and only its content changes, as in a layout around a router.
   */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /**
   * The page has left: go back in your own state, or in the history. Return a promise when that takes a moment; the page waits
   * outside until it settles.
   */
  onBack?: () => unknown;
  /** Called while the page moves: `0` it covers all, `1` it is gone. The same number is in `--swipe-back-progress` on the root. */
  onProgress?: (progress: number) => void;
  /**
   * Where a swipe may start, as a share of the width from the side the page came from. `1` is anywhere.
   *
   * @default 0.5
   */
  startArea?: number;
  /** No swiping. The back button still works. */
  isDisabled?: boolean;
  /** A mouse selects text instead of swiping; it still has the button. Fingers swipe as before. */
  isSelectable?: boolean;
}

const SwipeBackRoot = (props: SwipeBackRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "isOpen", "isSelectable", "onBack", "onProgress", "startArea"]);
  const isControlled = local.isOpen !== undefined;
  const given = accessorIfLive(local, "isOpen") as boolean | Signal<boolean> | (() => boolean) | undefined;
  const state = controllable<boolean>(given, true, () => {});
  const first = untrack(state.value);
  const root = createRef<HTMLDivElement>();
  let swipe: SwipeBackController | undefined;
  const attach = (): SwipeBackController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (swipe ??= attachSwipeBack(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSelectable() {
          return untrack(() => local.isSelectable);
        },
        get startArea() {
          return untrack(() => local.startArea);
        },
        onBack: () => local.onBack?.(),
        onProgress: (progress) => local.onProgress?.(progress),
        isOpen: isControlled ? () => untrack(state.value) : undefined,
      }));
    });
  clientEffect(
    () => {
      const isOpen = state.value();
      const controller = attach();
      if (isOpen) controller?.open();
      else controller?.close();
    },
    { when: "interaction" },
  );
  onCleanup(() => swipe?.destroy());
  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="swipe-back"
      data-swipe-back=""
      data-open={first ? "" : undefined}
      onPointerDown={(event) => attach()?.press(event)}
    >
      <Provider token={SwipeBackContext} value={{ isOpen: first, swipe: attach }}>
        {local.children}
      </Provider>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SwipeBack Under / Page
 * -----------------------------------------------------------------------------------------------*/
interface SwipeBackPageProps extends DivProps {}

const SwipeBackUnder = (props: SwipeBackPageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SwipeBackContext);
  return (
    <>
      <div
        {...rest}
        class={composeSlotClassName(SLOTS.under, local.class)}
        data-slot="swipe-back-under"
        data-swipe-back-under=""
        inert={context.isOpen === true}
      >
        {local.children}
      </div>
      <div class={SLOTS.dim()} data-slot="swipe-back-dim" data-swipe-back-dim="" aria-hidden="true" />
    </>
  );
};

const SwipeBackPage = (props: SwipeBackPageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SwipeBackContext);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.page, local.class)} data-slot="swipe-back-page" data-swipe-back-page="" inert={context.isOpen !== true}>
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SwipeBack Button
 * -----------------------------------------------------------------------------------------------*/
interface SwipeBackButtonProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "onClick"> {
  /** The icon. @default a chevron */
  children?: Content;
  class?: string;
  /** `"overlay"` reads well on a picture. @default "plain" */
  variant?: SwipeBackVariants["variant"];
}

const SwipeBackButton = (props: SwipeBackButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "variant"]);
  const context = useContext(SwipeBackContext);
  return (
    <button
      type="button"
      aria-label="Back"
      {...rest}
      class={swipeBackVariants({ variant: local.variant }).button({ class: local.class })}
      data-slot="swipe-back-button"
      data-swipe-back-button=""
      onClick={() => context.swipe?.()?.back()}
    >
      {local.children ?? <Icon icon={ChevronLeft} />}
    </button>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SwipeBack Layer
 * -----------------------------------------------------------------------------------------------*/
interface SwipeBackLayerProps extends DivProps {
  /**
   * How far it has moved against its page when the page is gone: `"-38%"` of its own width, or `"24px"`. Negative trails behind.
   *
   * @default "0px"
   */
  shift?: string;
  /** Its size by then. @default 1 */
  grow?: number;
  /** Its opacity by then. @default 1 */
  fade?: number;
}

const SwipeBackLayer = (props: SwipeBackLayerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fade", "grow", "shift"]);
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.layer, local.class)}
      data-slot="swipe-back-layer"
      data-swipe-back-layer=""
      data-shift={local.shift}
      data-grow={local.grow}
      data-fade={local.fade}
    >
      {local.children}
    </div>
  );
};

export { SwipeBackRoot, SwipeBackUnder, SwipeBackPage, SwipeBackButton, SwipeBackLayer };
export type { SwipeBackRootProps, SwipeBackPageProps, SwipeBackButtonProps, SwipeBackLayerProps };
