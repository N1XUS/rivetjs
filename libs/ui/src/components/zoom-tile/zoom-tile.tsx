import { attachZoomTile } from "@rivetjs/cdk/zoom-tile";
import type { ZoomTileController } from "@rivetjs/cdk/zoom-tile";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { zoomTileVariants } from "../../../styles/src/components/zoom-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

const SLOTS = zoomTileVariants();

/**
 * Whether the content is big, and the ways there and back. `useZoomTile()` returns it and an `overlay`
 * function gets it.
 */
interface ZoomTileState {
  /** Whether the content is big enough for small print, by two fingers or because it is open. */
  isNear: () => boolean;
  /** Whether the content stays big, after a double tap, a key or `open()`. */
  isOpen: () => boolean;
  /** Makes the content big, and it stays. */
  open: () => void;
  /** Brings the content back into its place. */
  close: () => void;
}

/** Connects the tile with your parts in the content and the overlay. */
const ZoomTileContext = createContext<ZoomTileState | undefined>(undefined);
/**
 * Whether the content is big, and the ways there and back, for your own parts in the content or the overlay.
 */
const useZoomTile = (): ZoomTileState => {
  const context = useContext(ZoomTileContext);
  if (!context) throw new Error("useZoomTile() outside ZoomTile");
  return context;
};

/** Props of the tile whose content can be looked at from close by. */
interface ZoomTileRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /**
   * A picture, a chart. As a function it gets an accessor that is `true` while the content is big enough for small print: show more
   * then.
   */
  children?: Content | ((isNear: () => boolean) => Content);
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Name for screen readers of the button that lies over the content, such as "Zoom the chart". */
  label: string;
  /** Its name while the content stays big: "Close the chart". @default label */
  closeLabel?: string;
  /**
   * Lies over the whole window while the content stays big: a caption, a close button, a download. Buttons, links and fields in it
   * work, a press on anything else goes through to the page behind and closes.
   */
  overlay?: Content | ((state: ZoomTileState) => Content);
  /** It stays big. A Signal is written too; with a plain value or an accessor the app follows `onOpenChange`. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** Keeps the content in its place, for fingers and keys. */
  isDisabled?: boolean;
  /** How far two fingers can zoom. @default 4 */
  maxScale?: number;
  /** It stays big after a double tap or a key, and it went back. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Classes of the layer above the page. The content is in it while it is big, so what the tile's place gave it can be given here. */
  layerClass?: string;
}

/**
 * Lifts its content off the page under two fingers and drops it back. The content itself moves, so a video
 * plays on and a chart keeps its state.
 */
const ZoomTileRoot = (props: ZoomTileRootProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "closeLabel",
    "isDisabled",
    "isOpen",
    "label",
    "layerClass",
    "maxScale",
    "onOpenChange",
    "overlay",
    "ref",
  ]);
  const root = createRef<HTMLDivElement>();
  const isNear = signal(false);
  const isOpen = signal(false);
  /** What the app wants, `undefined`: it leaves that to us. */
  const wanted = (): boolean | undefined => {
    const given = local.isOpen;
    return typeof given === "function" ? given() : given;
  };
  let zoom: ZoomTileController | undefined;
  /** The code behind the fingers, made at the first press or when the app opens the tile. */
  const attach = (): ZoomTileController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (zoom ??= attachZoomTile(element, {
        /** Read at each use, so that a later change counts. */
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        /** Read at each use, so that a later change counts. */
        get maxScale() {
          return untrack(() => local.maxScale);
        },
        /** Tells the content that it can show small print, or no longer. */
        onNearChange: (next) => isNear.set(next),
        /** Keeps the new state and tells the app, which may refuse it. */
        onOpenChange(next) {
          isOpen.set(next);
          const asked = untrack(wanted);
          if (asked === next) return;
          const given = untrack(() => local.isOpen);
          if (typeof given === "function" && "set" in given) given.set(next);
          local.onOpenChange?.(next);
          // Whoever holds the state may have refused it.
          if (asked !== undefined) queueMicrotask(follow);
        },
        /** The class of the layer above the page, ours and the app's together. */
        get layerClass() {
          // Without `untrack`: the build cannot read the class through it and would load tailwind-merge for everybody (10 KB).
          return composeSlotClassName(SLOTS.layer, local.layerClass);
        },
        backdropClass: SLOTS.backdrop(),
      }));
    });
  /** Opens or closes until it is what the app wants. */
  const follow = (): void => {
    const next = untrack(wanted);
    if (next === undefined || next === (zoom?.isOpen ?? false)) return;
    if (next) attach()?.open();
    else zoom?.close();
  };
  clientEffect(
    () => {
      wanted();
      attach();
      follow();
    },
    { when: "interaction" },
  );
  onCleanup(() => zoom?.destroy());

  const state: ZoomTileState = {
    isNear,
    isOpen,
    open: () => attach()?.open(),
    close: () => zoom?.close(),
  };
  /** The content. A function, as what is in it reads the context. */
  const content = (): Content => renderChildren(local.children, isNear);
  /** What lies over the window. A function, as what is in it reads the context. */
  const overlay = (): Content => renderChildren(local.overlay, state);
  return (
    <div
      data-slot="zoom-tile"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-zoom-tile=""
    >
      <Provider token={ZoomTileContext} value={state}>
        <div class={SLOTS.content()} data-slot="zoom-tile-content" data-zoom-content="">
          {content()}
        </div>
        <button
          type="button"
          class={SLOTS.handle()}
          aria-label={(isOpen() ? local.closeLabel : undefined) ?? local.label}
          aria-expanded={isOpen() ? "true" : "false"}
          data-slot="zoom-tile-handle"
          data-zoom-handle=""
          disabled={local.isDisabled}
          onPointerDown={(event) => attach()?.press(event)}
          onClick={(event) => attach()?.click(event)}
        />
        {local.overlay == null ? null : (
          <div class={SLOTS.overlay()} data-slot="zoom-tile-overlay" data-zoom-overlay="" hidden>
            {overlay()}
          </div>
        )}
      </Provider>
    </div>
  );
};

export { ZoomTileRoot, useZoomTile };
export type { ZoomTileRootProps, ZoomTileState };
