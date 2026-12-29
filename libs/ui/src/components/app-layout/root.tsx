import { createRouter, RouterContext } from "@rivetjs/cdk/links";
import { onCleanup } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import {
  _windowKeys,
  bindRef,
  clientEffect,
  clientEvent,
  Provider,
  ref as createRef,
} from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, StyleProp } from "../../utils/part-props.ts";
import { AppLayoutContext } from "./context.ts";
import type { AppLayoutLabels } from "./labels.ts";
import { cssLength } from "./length.ts";
import { createEngine, createLayoutContext, createLayoutState } from "./layout-state.ts";
import type { RowNameProps } from "./row-names.ts";
import { answerShortcut, widthOfPanel } from "./state.ts";
import type { OpenValue, PanelName } from "./state.ts";

const SLOTS = appLayoutVariants();

/** What an app passes to `AppLayout` to choose its look and to follow its panels. */
export interface AppLayoutRootProps extends Omit<ElementProps<"div">, "style"> {
  /** `plain` has hairlines, `cards` lets the parts float, `inset` puts the page on a card. @default "plain" */
  variant?: "plain" | "cards" | "inset";
  /** Where the links stand in a window: at the side, or in the bar on top. @default "side" */
  links?: "side" | "top";
  /** What is left of a shut menu: its icons, nothing, or it cannot be shut. @default "icon" */
  collapsible?: "icon" | "offcanvas" | "none";
  /** Side the menu stands on; the aside takes the other one. @default "left" */
  side?: "left" | "right";
  /** Height of the bar and the rows. @default "md" */
  size?: "sm" | "md";
  /** Whether the menu is open: a value, or a signal that follows. */
  open?: OpenValue;
  /** Whether the menu is open at first. @default true */
  defaultOpen?: boolean;
  /** Called when the menu opens or shuts beside the page. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Signal that says whether the menu lies open over the page of a phone, for an app that opens it itself. */
  phoneOpen?: Signal<boolean>;
  /** Whether the panel on the other side is open: a value, or a signal that follows. */
  asideOpen?: OpenValue;
  /** Whether the panel on the other side is open at first. @default true */
  defaultAsideOpen?: boolean;
  /** Called when the panel on the other side opens or shuts beside the page. */
  onAsideOpenChange?: (isOpen: boolean) => void;
  /** Width of the open menu, in pixels or as a CSS length. A new value moves the edge. @default 240 */
  menuWidth?: number | string;
  /** Called with the width in pixels while the edge of the menu is pulled, `isEnd` when it was let go. */
  onMenuWidthChange?: (width: number, isEnd: boolean) => void;
  /** Width of the open panel on the other side, in pixels or as a CSS length. @default 272 */
  asideWidth?: number | string;
  /** Called with the width in pixels while the edge of that panel is pulled, `isEnd` when it was let go. */
  onAsideWidthChange?: (width: number, isEnd: boolean) => void;
  /** Keeps everything inside the box of the layout, which then needs a height. @default false */
  contained?: boolean;
  /**
   * What scrolls: the whole document, or the content of the page alone, so its card keeps all four corners in sight. A contained layout
   * always scrolls the content.
   * @default "page", "content" for a layout that starts with `variant="inset"`
   */
  scrollMode?: "page" | "content";
  /** Keys that open and shut the menu, `false` for none. @default "mod+b" */
  toggleShortcut?: string | false | null;
  /** Keys that open and shut the panel on the other side. */
  asideToggleShortcut?: string | false | null;
  /**
   * Props for the `Tooltip.Content` that names a row beside its icon, such as `class`, `showArrow` or `offset`; `false` for no tooltips.
   */
  tooltip?: RowNameProps | false;
  /** Lets parts change place without a way, also for people who did not ask their system for it. @default false */
  reduceMotion?: boolean;
  /** Goes to a link inside without loading the document, for routers other than ours. */
  navigate?: (href: string, options: unknown) => void;
  /** Turns a path of your router into the address of the link. */
  useHref?: (href: string) => string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<AppLayoutLabels>;
  /** Styles of the element, CSS variables too. */
  style?: StyleProp;
  /** `Navbar`, `Sidebar`, `AppLayout.Page` and `Aside`, each where you like it, none of them needed. */
  children?: Content;
}

/** Holds the panels of a page together: who is open, how wide, and how one makes room for the other. */
export const AppLayoutRoot = (props: AppLayoutRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asideOpen",
    "asideToggleShortcut",
    "asideWidth",
    "children",
    "class",
    "collapsible",
    "contained",
    "defaultAsideOpen",
    "defaultOpen",
    "labels",
    "links",
    "menuWidth",
    "navigate",
    "onAsideOpenChange",
    "onAsideWidthChange",
    "onMenuWidthChange",
    "onOpenChange",
    "open",
    "phoneOpen",
    "reduceMotion",
    "ref",
    "scrollMode",
    "side",
    "size",
    "style",
    "toggleShortcut",
    "tooltip",
    "useHref",
    "variant",
  ]);
  const root = createRef<HTMLDivElement>();
  /** Read once: another look later must not take the place somebody has scrolled to. */
  const usualScroll = local.variant === "inset" ? "content" : "page";
  const state = createLayoutState(props);
  const engine = createEngine(props, state, root);
  onCleanup(() => engine.destroy());
  const context = createLayoutContext(props, state, root, engine);
  /** Turns a panel over for its keys, which may come before any touch. */
  const toggle = (panel: PanelName): void => {
    void engine.wake();
    if (panel === "menu") context.toggle();
    else context.toggleAside();
  };
  const router = props.navigate ? createRouter(props.navigate, props.useHref) : undefined;
  /** Puts the parts below the context, and below the router of the app when it has one. */
  const content = (): Content =>
    router ? (
      <Provider token={RouterContext} value={router}>
        {local.children}
      </Provider>
    ) : (
      local.children
    );

  clientEvent(window, "keydown", (event: KeyboardEvent) => answerShortcut(event, state, toggle), {
    preload: "interaction",
    standalone: false,
  });

  /** A panel the app opens over the page moves, shuts and names itself like one a person has opened. */
  const wakeWhenOpened = (): void => {
    if (state.menu.isOpenOver() || state.aside.isOpenOver()) void engine.wake();
  };
  clientEffect(wakeWhenOpened, { when: "interaction" });

  return (
    <div
      data-slot="app-layout"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      style={{
        "--shell-menu-width": widthOfPanel(state.menu, local.menuWidth),
        "--shell-menu-usual": cssLength(local.menuWidth),
        "--shell-aside-width": widthOfPanel(state.aside, local.asideWidth),
        "--shell-aside-usual": cssLength(local.asideWidth),
        ...local.style,
      }}
      data-variant={local.variant ?? "plain"}
      data-links={local.links ?? "side"}
      data-collapsible={local.collapsible ?? "icon"}
      data-side={local.side ?? "left"}
      data-size={local.size ?? "md"}
      data-scroll={local.contained ? "contained" : (local.scrollMode ?? usualScroll)}
      data-reduce-motion={local.reduceMotion ? "" : undefined}
      data-open={state.menu.control.value() ? "" : undefined}
      data-phone-open={state.menu.isOpenOver() ? "" : undefined}
      data-aside={state.aside.control.value() ? "" : undefined}
      data-wk={_windowKeys(state.menu.shortcut, state.aside.shortcut)}
      data-phone-aside={state.aside.isOpenOver() ? "" : undefined}
      onPointerOver={() => void engine.wake()}
      onPointerDown={(event) => void engine.wake(event)}
      onFocusIn={() => void engine.wake()}
      onKeyDown={(event) => {
        answerShortcut(event, state, toggle);
        void engine.wake(event);
      }}
    >
      <Provider token={AppLayoutContext} value={context}>
        {content()}
      </Provider>
      <i aria-hidden="true" data-shell-rim class={SLOTS.rim()} />
      <div aria-hidden="true" data-shell-fade="dim" class={SLOTS.dim()} />
      <i aria-hidden="true" data-shell-scrollbar class={SLOTS.scrollbar()}>
        <i />
      </i>
      <div aria-hidden="true" data-shell-flyout class={SLOTS.flyout()}>
        <b data-shell-flyout-name class={SLOTS.flyoutName()} />
      </div>
    </div>
  );
};
