// Rivet (no shadcn upstream; feature set scoped from public docs of commercial UI kits, independent implementation):
// an animated page switcher inside the sidebar — `SidebarPages` (value / defaultValue / onValueChange) holds the active
// page, `SidebarPage value` is one page. Drill-in / back navigation: a menu button sets the value
// (`useSidebarPages().setActiveValue("settings")`).
// - State = `controllable(value, defaultValue, onValueChange)`; without `defaultValue` the first page rendered is
//   active (`first`, set while the pages render).
// - Markup: `div[data-slot=sidebar-pages]` (inline `display: grid; overflow: hidden` — behaviour-critical: pages stack in
//   one cell, the slide is clipped) > `div[data-slot=sidebar-page][data-value]` (inline `grid-area: 1 / 1`). Inactive
//   pages: `hidden`, `inert`, `aria-hidden="true"`; the active one `data-active="true"`.
// - Nothing runs at load: the page's `hidden` binding (re-run on a change) starts the transition in a microtask (once
//   per container): the leaving page steps aside and pales (90 ms), then the entering page steps in from the side of its
//   order (260 ms; DOM order of the pages, RTL flips). A change on the way goes on from what is seen. Motion = Web
//   Animations of opacity and transform; `reduceMotion` (pages → menu / group options → provider) or
//   `prefers-reduced-motion` → instant switch. Focus inside the leaving page moves to the entering page's first
//   focusable element.
import { createContext, signal, untrack, useContext, type Signal } from "@rivetjs/reactivity";
import { Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { controllable, controlledValue, setControlledValue, type ControlledState } from "../interactions/controllable.ts";
import { dataBool } from "../utils/data-attrs.tsx";
import { mergeRefValues, renderProps, type ClassNameOrFunction, type RefValue, type StyleObject } from "../slots/index.tsx";
import { SidebarContext, SidebarMenuOptionsContext, sidebarReducedMotion } from "./state.ts";

const NONE = {};

/** `SidebarPages` state (serializable). */
export interface SidebarPagesState {
  /** @internal controlled value (`value` / `defaultValue` / `onValueChange`). */
  readonly control: ControlledState<string | undefined>;
  /** @internal the first page rendered (active when neither `value` nor `defaultValue` is given). */
  readonly first: Signal<string | undefined>;
  /** `reduceMotion` resolved at render (pages → options → provider). */
  readonly reduceMotion: boolean;
  /** @internal the pages container element. */
  readonly container: () => HTMLElement | null | undefined;
}

/** The `SidebarPages` in scope. */
export const SidebarPagesContext = createContext<SidebarPagesState | null>(null);

/** The active page value. */
export const sidebarPagesValue = (state: SidebarPagesState): string | undefined => state.control.value() ?? state.first();

/** Shows the page `value` (calls `onValueChange`; a plain controlled `value` only calls it). */
export function setSidebarPage(state: SidebarPagesState, value: string): void {
  untrack(() => {
    if ((controlledValue(state.control) ?? state.first()) === value) return;
    setControlledValue(state.control, value);
  });
}

/** `useSidebarPages()`: the nearest `SidebarPages` (throws outside one). */
export interface SidebarPagesContextValue {
  /** The active page value. */
  activeValue: () => string | undefined;
  /** Shows a page (drill in / back). */
  setActiveValue: (value: string) => void;
  /** Index of the active page in DOM order (`-1` before the pages render in the browser / on the server). */
  activeIndex: () => number;
  /** Page values in DOM order (empty on the server). */
  order: () => string[];
}

/** The page switcher of the nearest `SidebarPages`: accessors + setter (handlers resume). */
export function useSidebarPages(): SidebarPagesContextValue {
  const state = useContext(SidebarPagesContext);
  if (!state) throw new Error("useSidebarPages must be used within SidebarPages.");
  return {
    activeValue: () => sidebarPagesValue(state),
    setActiveValue: (value: string) => setSidebarPage(state, value),
    activeIndex: () => sidebarPageOrder(state).indexOf(sidebarPagesValue(state) ?? ""),
    order: () => sidebarPageOrder(state),
  };
}

const pageElements = (container: Element): HTMLElement[] =>
  Array.from(container.children).filter((c): c is HTMLElement => c.getAttribute("data-slot") === "sidebar-page");

function sidebarPageOrder(state: SidebarPagesState): string[] {
  const container = untrack(state.container);
  return container ? pageElements(container).map((p) => p.getAttribute("data-value") ?? "") : [];
}

// =================================================================================================
// SidebarPages
// =================================================================================================

export interface SidebarPagesProps {
  /** The active page (controlled): a value, a two-way Signal or an accessor. */
  value?: string | Signal<string> | (() => string);
  /** The page shown first (uncontrolled). @default the first page */
  defaultValue?: string;
  /** Called with the new page value on every switch. */
  onValueChange?: (value: string) => void;
  /** No motion between pages (instant switch). @default inherited from the menu / group / provider */
  reduceMotion?: boolean;
  /** @default "rv-SidebarPages" */
  class?: ClassNameOrFunction<{}>;
  style?: StyleObject;
  id?: string;
  "aria-label"?: string;
  children?: Content;
  ref?: RefValue<HTMLDivElement>;
}

/** Rivet: an animated page switcher inside the sidebar (drill-in / back); pages are `SidebarPage value`. */
export function SidebarPages(props: SidebarPagesProps) {
  const { value, defaultValue, onValueChange, reduceMotion, class: cls, style, id, children, ref } = props;
  const sidebar = useContext(SidebarContext);
  const inheritedReduce = useContext(SidebarMenuOptionsContext)?.reduceMotion;
  const ariaLabel = props["aria-label"];
  const reduce = reduceMotion ?? inheritedReduce ?? sidebar?.reduceMotion ?? false;
  const state: SidebarPagesState = {
    control: controllable<string | undefined>(value as never, defaultValue, onValueChange as never),
    first: signal<string | undefined>(undefined),
    reduceMotion: reduce,
    container: createRef<HTMLDivElement>(),
  };
  const rp = renderProps({ class: cls, children, values: NONE, defaultClassName: "rv-SidebarPages" });
  const refs = mergeRefValues(state.container as RefValue<HTMLDivElement>, ref);
  return (
    <div
      ref={refs as never}
      id={id}
      aria-label={ariaLabel}
      data-slot="sidebar-pages"
      data-sidebar="pages"
      data-reduce-motion={dataBool(reduce)}
      class={rp.class()}
      style={{ display: "grid", overflow: "hidden", ...style }}
    >
      {/* An element, not `provide(…, fn)`: on the server that ends before the content of nested parts is rendered. */}
      <Provider token={SidebarPagesContext} value={state}>
        {rp.children()}
      </Provider>
    </div>
  );
}

// =================================================================================================
// SidebarPage
// =================================================================================================

export interface SidebarPageProps {
  /** The page's value (`SidebarPages` `value`). */
  value: string;
  /** @default "rv-SidebarPage" */
  class?: ClassNameOrFunction<{}>;
  style?: StyleObject;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  children?: Content;
}

/** One page of `SidebarPages`; inactive pages are `hidden`, `inert` and `aria-hidden`. */
export function SidebarPage(props: SidebarPageProps) {
  const state = useContext(SidebarPagesContext);
  if (!state) throw new Error("SidebarPage must be rendered inside SidebarPages.");
  const { value, class: cls, style, id, children } = props;
  const ariaLabel = props["aria-label"],
    ariaLabelledby = props["aria-labelledby"];
  // No `value` / `defaultValue`: the first page rendered is the active one.
  if (untrack(state.control.value) === undefined && untrack(state.first) === undefined) state.first.set(value);
  const pageRef = createRef<HTMLDivElement>();
  const rp = renderProps({ class: cls, children, values: NONE, defaultClassName: "rv-SidebarPage" });
  return (
    <div
      ref={pageRef}
      id={id}
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      data-slot="sidebar-page"
      data-sidebar="page"
      data-value={value}
      data-active={dataBool(sidebarPagesValue(state) === value)}
      class={rp.class()}
      style={{ "grid-area": "1 / 1", "min-inline-size": "0", ...style }}
      hidden={sidebarPageHidden(state, value, pageRef) as never}
      inert={sidebarPagesValue(state) === value ? undefined : (true as never)}
      aria-hidden={sidebarPagesValue(state) === value ? undefined : "true"}
    >
      {rp.children()}
    </div>
  );
}

// =================================================================================================
// Transition
// =================================================================================================

// Last shown page per container (initialised from the DOM on the first change), scheduled containers.
const shown = new WeakMap<Element, string | undefined>();
const scheduled = new WeakSet<Element>();

/**
 * The page's `hidden` value (binding): static on the server / first read; on a change in the browser the leaving page
 * stays visible while it goes (the transition hides it), and the transition is scheduled.
 */
export function sidebarPageHidden(state: SidebarPagesState, value: string, pageRef: () => HTMLElement | null | undefined): true | undefined {
  const active = sidebarPagesValue(state) === value;
  const page = untrack(pageRef);
  const container = page?.parentElement;
  if (!page || !container) return active ? undefined : true;
  if (!shown.has(container))
    shown.set(
      container,
      pageElements(container)
        .find((p) => !p.hasAttribute("hidden"))
        ?.getAttribute("data-value") ?? undefined,
    );
  if (!scheduled.has(container)) {
    scheduled.add(container);
    queueMicrotask(() => {
      scheduled.delete(container);
      sidebarPagesTransition(container, state);
    });
  }
  if (active) return undefined;
  // The page shown so far goes first (the transition sets `hidden` when it settles).
  return value === shown.get(container) && !page.hasAttribute("hidden") ? undefined : true;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** How long the page before takes to go, and the next one to come after it, in ms. */
const GO = 90;
const COME = 260;
/** How far they stand aside when they are out of sight, in pixels: a step, not the whole width. */
const GO_BY = 16;
const COME_BY = 24;

/** Where a page stands on its way and how clear it is. */
interface PagePose {
  /** Opacity from 0 to 1, as the browser writes it. */
  opacity: string;
  /** Its way aside, as the browser writes it. */
  transform: string;
}

/** A page that is all there. */
const AT_REST: PagePose = { opacity: "1", transform: "none" };

/** What moves each page at the moment, to take it over or to stop it. */
const motions = new WeakMap<HTMLElement, Animation>();

/** Reads where a moving page is seen; one that does not move, or is not seen yet, has no pose. */
function poseOf(page: HTMLElement): PagePose | undefined {
  if (!motions.has(page)) return undefined;
  const { opacity, transform } = getComputedStyle(page);
  return Number(opacity) > 0 ? { opacity, transform } : undefined;
}

/** Takes the motion off a page. */
function letGo(page: HTMLElement): void {
  motions.get(page)?.cancel();
  motions.delete(page);
}

/**
 * Lets the page before step aside, then the next one step in, both from where they are seen. `towards` is 1 when the next page
 * comes from the right, else -1.
 */
function stepOver(enter: HTMLElement, leave: HTMLElement, towards: number, onEnd: () => void): void {
  const from = poseOf(leave) ?? AT_REST;
  const start = poseOf(enter) ?? { opacity: "0", transform: `translateX(${towards * COME_BY}px)` };
  letGo(enter);
  letGo(leave);
  const wait = GO * Number(from.opacity);
  const gone = { opacity: "0", transform: `translateX(${-towards * GO_BY}px)` };
  motions.set(leave, leave.animate([{ ...from }, gone], { duration: wait, easing: "ease-out", fill: "forwards" }));
  const come = enter.animate([{ ...start }, { ...AT_REST }], {
    duration: COME,
    delay: wait,
    easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    fill: "backwards",
  });
  motions.set(enter, come);
  come.onfinish = () => {
    onEnd();
    letGo(enter);
    letGo(leave);
  };
}

/** Puts the focus into a page, on the first thing that takes it. */
const focusPage = (page: HTMLElement): void => (page.querySelector<HTMLElement>(FOCUSABLE) ?? page).focus({ preventScroll: true });

/** Runs the page switch of `container`: one page goes, the next one comes, or both at once for people who want less motion. */
function sidebarPagesTransition(container: HTMLElement, state: SidebarPagesState): void {
  const now = untrack(() => sidebarPagesValue(state));
  const previous = shown.get(container);
  if (previous === now) return;
  shown.set(container, now);
  const pages = pageElements(container);
  /** Finds the page with a value. */
  const pageOf = (value: string | undefined) => pages.find((page) => page.getAttribute("data-value") === value);
  const enter = pageOf(now);
  const leave = pageOf(previous);
  for (const page of pages) {
    if (page === enter || page === leave) continue;
    letGo(page);
    page.setAttribute("hidden", "");
  }
  if (!enter) return leave?.setAttribute("hidden", "");
  enter.removeAttribute("hidden");
  if (!leave) return;
  const hadFocus = leave.contains(container.ownerDocument.activeElement);
  /** Hides the page that has gone. */
  const end = (): void => leave.setAttribute("hidden", "");
  if (state.reduceMotion || sidebarReducedMotion(false) || !container.getClientRects().length) {
    letGo(enter);
    letGo(leave);
    end();
  } else {
    const isRtl = getComputedStyle(container).direction === "rtl";
    const isForward = pages.indexOf(enter) > pages.indexOf(leave);
    stepOver(enter, leave, isForward === isRtl ? -1 : 1, end);
  }
  if (hadFocus) focusPage(enter);
}
