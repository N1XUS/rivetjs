import type { Gesture } from "../gestures/touch.ts";
import { attachAsideTurn } from "./aside-turn.ts";
import { addBranches, BRANCH_SPRING } from "./branches.ts";
import { attachCover, noteDistance } from "./cover.ts";
import { attachEdge, type Edge } from "./edge.ts";
import { addFades, fadeGoals } from "./fades.ts";
import { attachFingers, type PanelName } from "./fingers.ts";
import { addFlight } from "./flight.ts";
import { attachFlyout } from "./flyout.ts";
import { addFollowed } from "./followed.ts";
import { attachGlance } from "./glance.ts";
import { addLook, LOOK_SPRING } from "./look.ts";
import { addMarks, MARK_SPRING, type Marks } from "./marks.ts";
import { tuckLinks } from "./more.ts";
import { addPanels } from "./panels.ts";
import { addPieces } from "./pieces.ts";
import { partOf, partSelector, scrollerOf, stripCompanions } from "./parts.ts";
import { addShifted } from "./shifted.ts";
import { attachScrollbar } from "./scrollbar.ts";
import { limitsOf, usualWidthOf, widthOf, writeWidth } from "./sizes.ts";
import { createStage, type Stage } from "./stage.ts";
import { createShellState, PANELS, type ShellState } from "./state.ts";
import { attachStrip } from "./strip.ts";
import type { AppShellController, AppShellOptions } from "./types.ts";
import { watchShell, type ShellChange } from "./watch.ts";

/**
 * Makes a shell move. The page says how things are with attributes, its stylesheet lays every state out; this plays the way between two
 * states and answers to hands, keys and scrolling. Without it everything works, but changes at once.
 */
export function attachAppShell(root: HTMLElement, options: AppShellOptions = {}): AppShellController {
  const nav = partOf(root, "nav");
  const stage = createStage(root);
  const state = createShellState(root);
  const { isOver, isOpen, isTop, isRail, isAway, sideOf } = state;
  const marks = letMove(root, stage, state);
  const look = addLook(root, stage);
  const scroller = options.scroller?.() ?? scrollerOf(root);
  letFade(root, stage, state, scroller);
  const watch = watchShell(root, onChange);
  // After the watch: a change that also opens the panel is on its way by then.
  const turn = attachAsideTurn(root);
  const scrollbar = attachScrollbar(root, stage);
  const cover = attachCover(root, (panel) => setOpen(panel, false));
  const flyout = attachFlyout(root, { isRail, isTop, onShow: () => stage.play(), onName: options.onName });
  const glance = attachGlance(root, stage, { isAway, isBusy: () => !!flyout?.isOpen() });

  /** Writes into the page that a panel is open, tells the app, and keeps the rest in step. */
  function writeOpen(panel: PanelName, open: boolean): void {
    if (open === isOpen(panel)) return;
    flyout?.close(true);
    if (open) shutOther(panel);
    state.write(panel, open);
    if (panel === "menu") root.removeAttribute("data-glance");
    options.onOpenChange?.(panel, open, isOver(panel));
    updateCover();
    watch.forget();
  }

  /** Shuts the panel on the other side: two of them never lie over the page. */
  function shutOther(panel: PanelName): void {
    const other = panel === "menu" ? "aside" : "menu";
    if (isOver(other) && isOver(panel)) writeOpen(other, false);
  }

  /** Tells the cover which panel is over the page, and the stylesheet how tall it may be. */
  function updateCover(): void {
    const panel = state.covering();
    if (panel) noteDistance(root);
    cover.update(panel, state.isNarrow());
  }

  /** Opens or shuts a panel with its way. */
  function setOpen(panel: PanelName, open: boolean): void {
    if (open === isOpen(panel)) return;
    strip?.show();
    writeOpen(panel, open);
    stage.play();
  }

  /** Takes the page as it is after its words run the other way: everything changed sides at once, there is no way to show. */
  function turnRound(): void {
    flyout?.close(true);
    glance.end(true);
    update();
  }

  /** Plays the way of a change that came from the app. */
  function onChange(kind: ShellChange): void {
    if (kind === "direction") return turnRound();
    // First of all: it slows the colours down, and whatever reads the layout before that lets them jump.
    const calm = look.hasChanged() ? LOOK_SPRING : undefined;
    if (kind === "layout") {
      flyout?.close(true);
      if (!isAway()) glance.end(true);
      updateCover();
      tuck();
    }
    if (kind === "page") marks?.travel();
    stage.play({ layout: calm, page: MARK_SPRING, branch: BRANCH_SPRING }[kind]);
    if (kind !== "layout") flyout?.fit();
  }

  /** Puts links without room into "More". */
  const tuck = (): boolean => !!nav && isTop() && tuckLinks(nav);

  /** Takes the page as it is, without a way. */
  function update(): void {
    tuck();
    updateCover();
    stage.jump();
    watch.forget();
  }

  /** Lets a hand pull the edge of a panel. */
  function edgeOf(panel: PanelName): Edge | undefined {
    const handle = partOf(root, "edge", panel);
    if (!handle) return undefined;
    return attachEdge(handle, {
      root,
      stage,
      side: () => (sideOf(panel) === "left" ? "right" : "left"),
      limits: () => limitsOf(root, panel),
      canClose: () => panel === "aside" || root.getAttribute("data-collapsible") !== "none",
      isOpen: () => isOpen(panel),
      width: () => widthOf(root, panel),
      usual: () => usualWidthOf(root, panel),
      setWidth(width, isEnd) {
        writeWidth(root, panel, width);
        options.onWidthChange?.(panel, width, isEnd);
      },
      setOpen: (open) => writeOpen(panel, open),
    });
  }

  const edges = new Map(PANELS.map((panel) => [panel, edgeOf(panel)]));
  const fingers: Gesture = attachFingers(root, stage, { isOver, sideOf, isOpen, setOpen: writeOpen });
  const bar = partOf(root, "strip");
  const strip = bar
    ? attachStrip(bar, {
        root,
        scroller,
        stage,
        companions: () => stripCompanions(root, isTop()),
        isHeld: () => !!state.covering(),
      })
    : undefined;

  /** The edge whose press was handed over last; the way of that press may lead anywhere. */
  let pulled: Edge | undefined;

  /** Hands an early press or key to the edge it came from, any other press to the fingers, a scroll to the bar. */
  function take(event: Event): void {
    if (event.type === "scroll") return strip?.catchUp();
    if (event.type !== "keydown" && event.type !== "pointerdown")
      return pulled?.follow(event as PointerEvent);
    const handle = (event.target as Element).closest<HTMLElement>(partSelector("edge"));
    const edge = handle ? edges.get(handle.dataset.shellEdge as PanelName) : undefined;
    if (event.type === "keydown") return edge?.key(event as KeyboardEvent);
    pulled = edge;
    (edge ?? fingers).press(event as PointerEvent);
  }

  let width = root.clientWidth;

  /**
   * Takes a new size of the shell. A way that is played goes on, and what a finger holds stays in the hand, unless the shell got another
   * width, which may be another layout. The first word about the size comes a picture after the start, when a finger may be at work already.
   */
  function onSize(): void {
    const isAsWide = width === root.clientWidth;
    width = root.clientWidth;
    if (!isAsWide || !(stage.isHeld || stage.film.isPlaying)) return update();
    updateCover();
    if (stage.isHeld) return;
    stage.play();
  }

  const sizes = new ResizeObserver(onSize);
  sizes.observe(root);
  let isGone = false;
  const { fonts } = root.ownerDocument;
  // Only for letters still on their way: taking the page as it is would forget a change made in the task that attached the shell.
  if (fonts?.status === "loading") void fonts.ready.then(() => isGone || onSize());
  updateCover();

  return {
    isOpen,
    isOver,
    setOpen,
    /** Turns a panel over to its other state. */
    toggle: (panel) => setOpen(panel, !isOpen(panel)),
    take,
    update,
    /** Stops all parts in the reverse order of their start. */
    destroy() {
      isGone = true;
      sizes.disconnect();
      watch.destroy();
      for (const part of [
        strip,
        fingers,
        ...edges.values(),
        glance,
        flyout,
        cover,
        look,
        marks,
        turn,
        scrollbar,
      ])
        part?.destroy();
      stage.film.destroy();
    },
  };
}

/** Lets everything find its way between two layouts: panels and page, rows, marks, links. Gives back the marks. */
function letMove(root: HTMLElement, stage: Stage, { isOpen, isTop }: ShellState): Marks | undefined {
  const nav = partOf(root, "nav");
  addFollowed(root, stage);
  addShifted(root, stage);
  addBranches(root, stage);
  const marks = nav ? addMarks(nav, stage) : undefined;
  addPanels(root, stage, isOpen);
  addFlight(root, stage, isTop);
  addPieces(root, stage, isTop);
  return marks;
}

/** Lets names, shades and parts of the bar fade with the panels, and with what is scrolled. */
function letFade(root: HTMLElement, stage: Stage, state: ShellState, scroller: Element): void {
  addFades(root, stage, fadeGoals(state), {
    travel: () => widthOf(root, "menu") - limitsOf(root, "menu").closed,
    scrolled: () => scroller.scrollTop,
    isNarrow: state.isNarrow,
  });
}
