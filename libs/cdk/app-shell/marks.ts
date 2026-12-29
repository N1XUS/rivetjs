import { isStaying, itemAround, partOf, partSelector, rowOf } from "./parts.ts";
import { isStill } from "./still.ts";
import { layoutIn } from "./places.ts";
import type { Stage } from "./stage.ts";

/** The spring of the mark on its way to another page. */
export const MARK_SPRING = { stiffness: 520, damping: 45 } as const;
/** The spring of the grey under the pointer: quick, or it trails behind. */
const HOVER_SPRING = { stiffness: 900, damping: 60 } as const;
/** How long the grey takes to go when the pointer has left, in ms. */
const FADE = 220;
/** The same when the mark of the page is on its way and must not run into it. */
const QUICK_FADE = 90;
/** How long the grey stays away while the mark travels, in ms. */
const TRAVEL = 280;
/** The grey never comes from farther than this, in pixels: it would cross the whole menu. */
const NEAR = 42;

/** The two marks of a menu: one under the page that is open, one under the pointer. */
export interface Marks {
  /** Tells that another page is open: the mark is about to travel. */
  travel(): void;
  /** Stops listening and hides both marks. */
  destroy(): void;
}

/** Finds the row that stands for the open page: its own, or that of the branch it lies in when that is closed or stands beside the icons. */
function currentRow(nav: HTMLElement): HTMLElement | null {
  let row = nav.querySelector<HTMLElement>(
    `${partSelector("row")}[aria-current]:not([aria-current="false"])`,
  );
  while (row && (!isStaying(row) || row.closest("[data-flyout]"))) {
    const item = row.closest(partSelector("item"));
    row = rowOf(item && itemAround(item));
  }
  return row;
}

/**
 * Finds the row that something under the pointer belongs to. The gap between two pages belongs to none of them (`undefined`), least of
 * all to the row above them. Pages in the panel beside the icons light up by themselves; in the menu it is the row they came out of.
 */
function rowUnder(target: Element): HTMLElement | null | undefined {
  const panel = target.closest("[data-flyout]");
  if (panel) return rowOf(panel.closest(partSelector("item")));
  const item = target.closest(partSelector("item"));
  const row = target.closest<HTMLElement>(partSelector("row"));
  if (!row && item?.contains(target.closest(partSelector("branch")))) return undefined;
  return row ?? rowOf(item);
}

/** Finds what a mark covers: the row, or in a bar the whole item when a count stands beside the words and shares their ground. */
const groundOf = (row: HTMLElement): HTMLElement =>
  getComputedStyle(row).position === "static" ? row.closest<HTMLElement>(partSelector("item"))! : row;

/** Lets the mark fade together with a group that a narrow menu has no room for. */
function fadeWithGroup(box: HTMLElement, row: HTMLElement | null): void {
  const group = row?.parentElement?.closest(partSelector("fade", "words"));
  if (group) box.setAttribute("data-shell-fade", "words");
  else box.removeAttribute("data-shell-fade");
}

/**
 * Lays a mark under a row, or takes it away. The place is a style, so it stays when the script rests. It counts from the side where lines
 * begin: rows keep that distance when the menu gets another width.
 */
function layUnder(box: HTMLElement, home: HTMLElement, row: HTMLElement | null): void {
  box.toggleAttribute("data-on", !!row);
  if (!row) return;
  const ground = groundOf(row);
  const { left, top } = layoutIn(home, ground);
  const isRtl = getComputedStyle(home).direction === "rtl";
  const start = isRtl ? home.clientWidth - left - ground.offsetWidth : left;
  Object.assign(box.style, {
    insetInlineStart: `${start}px`,
    top: `${top}px`,
    width: `${ground.offsetWidth}px`,
    height: `${ground.offsetHeight}px`,
  });
}

/**
 * Moves the marks of a menu. Both are boxes that the page brings (`data-shell-box`), with three pieces each, so their corners stay round
 * while the menu gets narrow. They never tell two stories: the grey is not drawn under the open page, and steps aside while that mark is
 * on its way.
 */
export function addMarks(nav: HTMLElement, stage: Stage): Marks | undefined {
  const current = partOf(nav, "box", "current");
  const hover = partOf(nav, "box", "hover");
  if (!current || !hover) return undefined;
  const home = current.offsetParent as HTMLElement;
  /** The row under the pointer, also while the grey keeps away from it. */
  let aimed: HTMLElement | null = null;
  let travelling = 0;

  stage.add({
    /** Lays both marks where their rows are in the new layout. */
    prepare() {
      const row = currentRow(nav);
      layUnder(current, home, row);
      fadeWithGroup(current, row);
      if (hover.hasAttribute("data-on")) layUnder(hover, home, isWelcome(aimed) ? aimed : null);
    },
  });

  /** Tells whether the grey may lie under a row now. */
  const isWelcome = (row: HTMLElement | null): boolean =>
    !!row?.isConnected && !travelling && isStaying(row) && row !== currentRow(nav);

  /** Lets the grey go where it is: a copy fades there, so another row can light up meanwhile. */
  function fadeOut(duration: number): void {
    if (!hover!.hasAttribute("data-on")) return;
    if (!isStill(nav)) {
      const ghost = hover!.cloneNode(true) as HTMLElement;
      [...ghost.children].forEach(
        (piece, i) =>
          ((piece as HTMLElement).style.transform = getComputedStyle(hover!.children[i]!).transform),
      );
      hover!.after(ghost);
      ghost.animate([{ opacity: getComputedStyle(hover!).opacity }, { opacity: 0 }], {
        duration,
        easing: "ease-out",
      }).onfinish = () => ghost.remove();
    }
    hover!.removeAttribute("data-on");
  }

  /** Keeps the grey at most one row away from where it goes. */
  function keepNear(): void {
    for (const piece of hover!.children) {
      const y = stage.followers.valueOf(piece as HTMLElement, "y");
      if (y && Math.abs(y.place - y.goal) > NEAR) y.place = y.goal + NEAR * Math.sign(y.place - y.goal);
    }
  }

  /** Notes where the pointer is. From then on rows have no grey of their own, or two would be seen at once. */
  function aim(row: HTMLElement | null): void {
    aimed = row;
    nav.toggleAttribute("data-aimed", !!row);
    light();
  }

  /** Brings the grey under the row that the pointer is over, or lets it go. */
  function light(): void {
    if (!isWelcome(aimed)) return fadeOut(travelling ? QUICK_FADE : FADE);
    const isNew = !hover!.hasAttribute("data-on");
    stage.film.catchUp();
    stage.film.loosen();
    layUnder(hover!, home, aimed);
    if (isNew) stage.followers.arrive(hover!.children);
    else {
      stage.followers.read(HOVER_SPRING);
      keepNear();
    }
    stage.play();
  }

  /** Notes the row under a mouse or a pen. A finger has no place where it rests. */
  function onOver(event: PointerEvent): void {
    if (event.pointerType === "touch") return;
    const row = rowUnder(event.target as Element);
    if (row && row !== aimed) aim(row);
  }

  /** Lets the grey go with the pointer. */
  function onLeave(): void {
    aim(null);
  }

  nav.addEventListener("pointerover", onOver, { passive: true });
  nav.addEventListener("pointerleave", onLeave, { passive: true });

  return {
    /** Keeps the grey away until the mark has arrived. */
    travel() {
      clearTimeout(travelling);
      travelling = window.setTimeout(() => {
        travelling = 0;
        light();
      }, TRAVEL);
      light();
    },
    /** Leaves the menu without marks and listeners. */
    destroy() {
      clearTimeout(travelling);
      nav.removeEventListener("pointerover", onOver);
      nav.removeEventListener("pointerleave", onLeave);
      nav.removeAttribute("data-aimed");
      for (const box of [current, hover]) box.removeAttribute("data-on");
    },
  };
}
