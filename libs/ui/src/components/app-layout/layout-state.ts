import { batch, untrack } from "@rivetjs/reactivity";
import type { Ref } from "@rivetjs/runtime/dom";

import { accessorIfLive } from "../../utils/live.tsx";
import type { AppLayoutContextValue } from "./context.ts";
import { COOKIES, REMEMBERED, rememberedLayout } from "./cookies.ts";
import { createLayoutEngine, edgeOf } from "./engine.ts";
import type { LayoutEngine } from "./engine.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { AppLayoutRootProps } from "./root.tsx";
import { createPanelState, isPanelOpen, measureOver, setPanelOpen, togglePanel } from "./state.ts";
import type { LayoutState, OpenValue } from "./state.ts";

/** Width of the layout in pixels below which the menu lies over the page. */
const MENU_OVER_BELOW = 768;
/** Width of the layout in pixels below which the panel on the other side lies over the page. */
const ASIDE_OVER_BELOW = 932;

/** Makes the state of both panels out of the props of the layout. */
export const createLayoutState = (props: AppLayoutRootProps): LayoutState => ({
  menu: createPanelState({
    open: accessorIfLive(props, "open") as OpenValue | undefined,
    defaultOpen: props.defaultOpen ?? true,
    onOpenChange: (isOpen) => props.onOpenChange?.(isOpen),
    shortcut: props.toggleShortcut === undefined ? "mod+b" : props.toggleShortcut || null,
    cookie: COOKIES.menu,
    overBelow: MENU_OVER_BELOW,
    openOver: props.phoneOpen,
  }),
  aside: createPanelState({
    open: accessorIfLive(props, "asideOpen") as OpenValue | undefined,
    defaultOpen: props.defaultAsideOpen ?? true,
    onOpenChange: (isOpen) => props.onAsideOpenChange?.(isOpen),
    shortcut: props.asideToggleShortcut || null,
    cookie: COOKIES.aside,
    overBelow: ASIDE_OVER_BELOW,
  }),
});

/**
 * Takes over what the script in the head has put back: the page was built with other values, and the first change has to start from what
 * people see. The app is not told, since nobody has changed anything.
 */
function takeRemembered(props: AppLayoutRootProps, { menu, aside }: LayoutState, root: HTMLElement): void {
  if (!root.hasAttribute(REMEMBERED)) return;
  root.removeAttribute(REMEMBERED);
  const last = rememberedLayout(document.cookie);
  batch(() => {
    if (!menu.control.isControlled) menu.control.value.set(last.defaultOpen ?? untrack(menu.control.value));
    if (!aside.control.isControlled)
      aside.control.value.set(last.defaultAsideOpen ?? untrack(aside.control.value));
  });
  for (const [name, panel, pixels, asked] of [
    ["menu", menu, last.menuWidth, props.menuWidth],
    ["aside", aside, last.asideWidth, props.asideWidth],
  ] as const) {
    if (!pixels) continue;
    panel.pulled = { pixels, asked };
    edgeOf(root, name)?.setAttribute("aria-valuenow", `${pixels}`);
  }
}

/** Makes the engine that moves the parts, and hands the widths it writes to the app. */
export const createEngine = (
  props: AppLayoutRootProps,
  state: LayoutState,
  root: Ref<HTMLDivElement>,
): LayoutEngine =>
  createLayoutEngine({
    state,
    root,
    tooltip: () => props.tooltip,
    onUse: (element) => takeRemembered(props, state, element),
    onWidthChange(panel, width, isEnd) {
      const isMenu = panel === "menu";
      state[panel].pulled = { pixels: width, asked: isMenu ? props.menuWidth : props.asideWidth };
      (isMenu ? props.onMenuWidthChange : props.onAsideWidthChange)?.(width, isEnd);
    },
  });

/** Reads a width in pixels, and takes ours where the app gave another unit or none. */
const pixels = (width: number | string | undefined, ours: number): number =>
  typeof width === "number" ? width : ours;

/** Makes what the parts and `useAppLayout` read and call. */
export const createLayoutContext = (
  props: AppLayoutRootProps,
  state: LayoutState,
  root: Ref<HTMLDivElement>,
  { wake, whenReady }: LayoutEngine,
): AppLayoutContextValue => ({
  state,
  root,
  wake,
  whenReady,
  /** Looks up one text, the word of the app first. */
  label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
  /** Tells how wide a panel is before anybody pulls its edge. */
  usualWidth: (panel) => (panel === "menu" ? pixels(props.menuWidth, 240) : pixels(props.asideWidth, 272)),
  /** Says whether the links stand in the bar on top. */
  isOnTop: () => props.links === "top",
  /** Says whether the menu lies over the page. */
  isPhone: () => !!state.menu.isOver(),
  /** Says whether the menu is open right now. */
  isOpen: () => isPanelOpen(state.menu),
  /** Says whether the other panel is open right now. */
  isAsideOpen: () => isPanelOpen(state.aside),
  /** Opens or shuts the menu, wherever it lies. */
  setOpen: (isOpen) => whenReady(() => setPanelOpen(state, "menu", isOpen, measureOver(state.menu, root()))),
  /** Opens or shuts the panel on the other side. */
  setAsideOpen: (isOpen) =>
    whenReady(() => setPanelOpen(state, "aside", isOpen, measureOver(state.aside, root()))),
  /** Turns the menu to its other state. */
  toggle: () => whenReady(() => togglePanel(state, "menu", root())),
  /** Turns the other panel to its other state. */
  toggleAside: () => whenReady(() => togglePanel(state, "aside", root())),
  /** Shuts the menu that lies over the page. */
  closeMenu: () => state.menu.isOpenOver.set(false),
});
