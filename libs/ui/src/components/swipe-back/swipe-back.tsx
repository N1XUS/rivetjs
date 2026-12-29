import { controllable } from "@rivetjs/cdk/interactions";
import { attachSwipeBack } from "@rivetjs/cdk/swipe-back";
import type { SwipeBackController } from "@rivetjs/cdk/swipe-back";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronLeft } from "lucide";

import { swipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";
import type { SwipeBackVariants } from "../../../styles/src/components/swipe-back/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";

const SLOTS = swipeBackVariants();

/** Props of the parts that are drawn as a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "onProgress"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Whether the page is shown, and the way back. `useSwipeBack()` returns it. */
interface SwipeBackState {
  /** Whether the page is shown, as the app says in `isOpen`. Always `true` when that is left out. */
  isOpen: () => boolean;
  /** What the back button does: the page leaves, then `onBack`. */
  back: () => void;
}
/** What the root shares with the pages and the button. */
interface SwipeBackContextValue {
  /**
   * Whether the page is shown on the first picture. From the first press on the cdk writes `data-open` and
   * `inert` itself.
   */
  first: boolean;
  /** Whether the page is shown, and the way back, also for the app. */
  state: SwipeBackState;
}

/** Connects the root with the pages, the button and your own parts. */
const SwipeBackContext = createContext<SwipeBackContextValue | undefined>(undefined);
/** The `SwipeBack` whose page this one stands in. What lies in `Under` is shown on that page, so its back button goes back there. */
const AroundContext = createContext<SwipeBackContextValue | undefined>(undefined);
/** What the root shares, for one of its parts. Outside of a `SwipeBack` it throws and names the part. */
const useSwipe = (part: string): SwipeBackContextValue => {
  const context = useContext(SwipeBackContext);
  if (!context) throw new Error(`${part} outside SwipeBack`);
  return context;
};
/** Whether the page is shown, and the way back, for your own parts inside a `SwipeBack`. */
const useSwipeBack = (): SwipeBackState => useSwipe("useSwipeBack()").state;

/** Props of the frame that holds the page and the one below it. */
interface SwipeBackRootProps extends DivProps {
  /** `SwipeBack.Under` (optional) and `SwipeBack.Page`. A `SwipeBack` in the page makes a stack: see "Pages on pages". */
  children?: Content;
  /**
   * Is the page shown? Going back asks you to turn it off in `onBack`; a page that stays on comes back. Leave it out when the page is
   * always there and only its content changes, as in a layout around a router.
   */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /**
   * The page has left, or something below it is pressed on its way out: go back in your own state, or in the history. Return a promise when that takes a moment; the page waits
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
  /** Keeps fingers and mouse from moving the page. The back button still works. */
  isDisabled?: boolean;
  /** A mouse selects text instead of swiping; it still has the button. Fingers swipe as before. */
  isSelectable?: boolean;
}

/**
 * Holds a page over the one people came from. The page follows a finger to the side, and past the middle it
 * goes back.
 */
const SwipeBackRoot = (props: SwipeBackRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isDisabled",
    "isOpen",
    "isSelectable",
    "onBack",
    "onPointerDown",
    "onProgress",
    "ref",
    "startArea",
  ]);
  const isControlled = local.isOpen !== undefined;
  const given = accessorIfLive(local, "isOpen") as boolean | Signal<boolean> | (() => boolean) | undefined;
  const state = controllable<boolean>(given, true, () => {});
  const first = untrack(state.value);
  const root = createRef<HTMLDivElement>();
  let swipe: SwipeBackController | undefined;
  /** The code behind the finger, made when it is first needed. */
  const attach = (): SwipeBackController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (swipe ??= attachSwipeBack(element, {
        /** Read at each use, so that a later change counts. */
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        /** Read at each use, so that a later change counts. */
        get isSelectable() {
          return untrack(() => local.isSelectable);
        },
        /** Read at each use, so that a later change counts. */
        get startArea() {
          return untrack(() => local.startArea);
        },
        /** Asks the app to go back, which may answer with a promise. */
        onBack: () => local.onBack?.(),
        /** Tells the app how far the page has moved. */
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
  const around = useContext(SwipeBackContext);
  const context: SwipeBackContextValue = {
    first,
    state: {
      isOpen: state.value,
      /** Lets the page leave, also before the first touch. */
      back: () => attach()?.back(),
    },
  };
  return (
    <div
      data-slot="swipe-back"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-swipe-back=""
      data-open={first ? "" : undefined}
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        attach()?.press(event);
      }}
    >
      <Provider token={AroundContext} value={around}>
        <Provider token={SwipeBackContext} value={context}>
          {local.children}
        </Provider>
      </Provider>
    </div>
  );
};

/** Props of the two pages. */
interface SwipeBackPageProps extends DivProps {}

/** The page below, the one people came from. It is dimmed and comes along while the upper one leaves. */
const SwipeBackUnder = (props: SwipeBackPageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { first } = useSwipe("SwipeBack.Under");
  const around = useContext(AroundContext);
  return (
    <>
      <div
        data-slot="swipe-back-under"
        {...rest}
        ref={local.ref}
        class={composeSlotClassName(SLOTS.under, local.class)}
        data-swipe-back-under=""
        inert={first}
      >
        {around ? (
          <Provider token={SwipeBackContext} value={around}>
            {local.children}
          </Provider>
        ) : (
          local.children
        )}
      </div>
      <div class={SLOTS.dim()} data-slot="swipe-back-dim" data-swipe-back-dim="" aria-hidden="true" />
    </>
  );
};

/** The page on top, the one that leaves. It needs a background you cannot see through. */
const SwipeBackPage = (props: SwipeBackPageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { first } = useSwipe("SwipeBack.Page");
  return (
    <div
      data-slot="swipe-back-page"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.page, local.class)}
      data-swipe-back-page=""
      inert={!first}
    >
      {local.children}
    </div>
  );
};

/** Props of the button that goes back. */
interface SwipeBackButtonProps extends Omit<
  JSX.IntrinsicElements["button"],
  "class" | "children" | "render"
> {
  /** An icon or a word of yours in the button. @default a chevron */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** A button for the page, or `"overlay"`, which reads well on a picture. @default "plain" */
  variant?: SwipeBackVariants["variant"];
  /**
   * An element of your own, such as a link to the page below: spread the props it gets. A plain click takes the way back with the
   * movement, a click with Ctrl or Cmd opens the link in a new tab.
   */
  render?: DOMRenderProps<"button", SwipeBackState>["render"];
}

/**
 * The button that goes back with the same movement as a swipe. Show it always, as not everybody can swipe.
 */
const SwipeBackButton = (props: SwipeBackButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref", "render", "variant"]);
  const { state } = useSwipe("SwipeBack.Button");
  /** Goes back, unless the app refused the click or a link should open in a new tab. */
  const click = (event: MouseEvent): void => {
    if (!appFirst(local.onClick, event)) return;
    if ((event.currentTarget as Element).matches("a[href]")) {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
    }
    state.back();
  };
  /** The icon, for our button and for an element of the app. */
  const content = (): Content => local.children ?? <Icon icon={ChevronLeft} />;
  /** The class of the button, ours and the app's together. */
  const classOf = (): string => swipeBackVariants({ variant: local.variant }).button({ class: local.class });
  if (local.render) {
    return local.render(
      {
        "aria-label": "Back",
        "data-slot": "swipe-back-button",
        ...rest,
        ref: local.ref,
        class: classOf,
        "data-swipe-back-button": "",
        onClick: click,
        children: content,
      },
      state,
    );
  }
  return (
    <button
      type="button"
      aria-label="Back"
      data-slot="swipe-back-button"
      {...rest}
      ref={local.ref}
      class={classOf()}
      data-swipe-back-button=""
      onClick={click}
    >
      {content()}
    </button>
  );
};

/** Props of a thing in the page that moves faster or slower than the page. */
interface SwipeBackLayerProps extends DivProps {
  /**
   * How far it has moved against its page when the page is gone: `"-38%"` of its own width, or `"24px"`. Negative trails behind.
   *
   * @default "0px"
   */
  shift?: string;
  /** Its size when the page is gone, as a share of the size it has. @default 1 */
  grow?: number;
  /** Its opacity when the page is gone, from 0 to 1. @default 1 */
  fade?: number;
}

/**
 * A picture or a text in the page that moves on its own while the page leaves, which gives the page depth.
 */
const SwipeBackLayer = (props: SwipeBackLayerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "fade", "grow", "ref", "shift"]);
  return (
    <div
      data-slot="swipe-back-layer"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.layer, local.class)}
      data-swipe-back-layer=""
      data-shift={local.shift}
      data-grow={local.grow}
      data-fade={local.fade}
    >
      {local.children}
    </div>
  );
};

export { SwipeBackRoot, SwipeBackUnder, SwipeBackPage, SwipeBackButton, SwipeBackLayer, useSwipeBack };
export type {
  SwipeBackRootProps,
  SwipeBackPageProps,
  SwipeBackButtonProps,
  SwipeBackLayerProps,
  SwipeBackState,
};
