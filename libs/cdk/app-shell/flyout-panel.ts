import { BRANCH_SPRING } from "./branches.ts";
import { createFlyoutWay, type FlyoutWay } from "./flyout-way.ts";
import { partOf } from "./parts.ts";
import { zoomOf, type Rect } from "./places.ts";
import { isStill } from "./still.ts";
import { FRAME, createFilmValue, moveAlong, trackOf, type FilmValue, type Track } from "./track.ts";

/** Pixels between a row and what comes out below it, or beside it: that one stands clear of the edge of the menu. */
const GAP = 8;
const GAP_BESIDE = 12;
/** How far a panel with pages reaches above its row, so its first words stand near the icon. */
const RISE = 4;
/** Pixels it keeps from the edge of the window. */
const RIM = 8;
/** How long it moves on to the next row, and fades when it goes on the way there, in ms. */
const MOVE = 220;
const GO = 110;
/** Fast at first, then it settles; the same curve for both. */
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** What comes out beside a row: its pages, with its name above them. */
export interface FlyoutContent {
  /** The row it belongs to. */
  row: HTMLElement;
  /** Name of the row, left out where it can be read already. */
  name?: string;
  /** The pages below the row; they stay where they are in the page and are only laid out elsewhere. */
  branch: HTMLElement;
}

/** The small panel beside the icons. */
export interface FlyoutPanel {
  /** Shows something beside a row, or moves on to it from the row before. */
  show(content: FlyoutContent): void;
  /** Lets it go; `isQuiet` without a way. */
  hide(isQuiet?: boolean): void;
  /** Takes the size its pages have now, in step with those that come out or go in. */
  fit(): void;
  /** Tells where its ground is on the screen. */
  box(): DOMRect;
  /** Tells whether an element belongs to what is shown. */
  contains(element: Element | null): boolean;
}

/** A ground that gets taller or shorter with its pages. */
interface Growth {
  /** Its height in pixels, on the spring of the pages. */
  height: FilmValue;
  /** The way of that height, worked out ahead. */
  track: Track;
  /** The animation that tells how far it is. */
  motion: Animation;
}

/** Puts an element at a place of the screen, whatever its `position: fixed` counts from. */
function placeAt(element: HTMLElement, zoom: number, left: number, top: number): void {
  Object.assign(element.style, { left: "0px", top: "0px", right: "auto" });
  const from = element.getBoundingClientRect();
  element.style.left = `${(left - from.left) / zoom}px`;
  element.style.top = `${(top - from.top) / zoom}px`;
}

/** Creates the panel. The page brings its ground (`data-shell-flyout`) with a place for the name (`data-shell-flyout-name`). */
export function createFlyoutPanel(root: HTMLElement, isBelow: () => boolean): FlyoutPanel | undefined {
  const ground = partOf(root, "flyout");
  const label = ground && partOf(ground, "flyout-name");
  if (!ground || !label) return undefined;
  let shown: FlyoutContent | undefined;
  /** The pages that are still fading away after the panel was let go. */
  let leaving: HTMLElement | undefined;
  let motions: Animation[] = [];
  let growth: Growth | undefined;
  /** The way of the pages out of their row and back. */
  let way: FlyoutWay | undefined;

  /** Plays something, unless the person wants no motion. */
  function play(
    element: HTMLElement,
    frames: Keyframe[],
    duration: number,
    easing = EASE,
  ): Animation | undefined {
    if (isStill(root)) return undefined;
    const motion = element.animate(frames, { duration, easing });
    motions.push(motion);
    return motion;
  }

  /** Stops everything that moves here. */
  function stop(): void {
    for (const motion of motions) motion.cancel();
    motions = [];
    growth = undefined;
    way?.stop();
    way = undefined;
  }

  /** Tells how tall the ground is seen at the moment, and how fast that changes. */
  function heightNow(): FilmValue {
    if (growth?.motion.playState !== "running")
      return createFilmValue(ground!.offsetHeight, { ...BRANCH_SPRING, precision: 0.05 });
    moveAlong(growth.height, growth.track, Number(growth.motion.currentTime ?? 0));
    return growth.height;
  }

  /** Lays the ground out anew around pages that got more or fewer, and plays the way there. */
  function fit(): void {
    // On its way out it takes the new size at the end.
    if (!shown || way?.isRunning()) return;
    const height = heightNow();
    const before = ground!.getBoundingClientRect();
    stop();
    const place = layOut(shown);
    height.goal = place.height;
    const change = height.goal - height.place;
    if (Math.abs(change) < 1) return;
    const zoom = zoomOf(root);
    const track = trackOf(height);
    const duration = (track.places.length - 1) * FRAME;
    /** Tells how much of the way is left on each picture, as a share. */
    const left = track.places.map((now) => (place.height - now) / change);
    const up = (before.top - place.top) / zoom;
    const width = before.width / zoom - place.width;
    const motion = play(
      ground!,
      track.places.map((now, i) => ({
        height: `${now}px`,
        width: `${place.width + width * left[i]!}px`,
        translate: `0 ${up * left[i]!}px`,
      })),
      duration,
      "linear",
    );
    if (motion) growth = { height, track, motion };
    /** The name and the room around the pages; what is below the ground is cut. */
    const around = place.height - shown.branch.offsetHeight;
    play(
      shown.branch,
      track.places.map((now, i) => ({
        translate: `0 ${up * left[i]!}px`,
        maxHeight: `${now - around}px`,
        overflow: "clip",
      })),
      duration,
      "linear",
    );
  }

  /** Gives a branch back to the menu. */
  function release(branch: HTMLElement | undefined): void {
    if (!branch) return;
    branch.removeAttribute("data-flyout");
    branch.style.left = branch.style.top = branch.style.right = "";
  }

  /** Lays out the ground around the name and the pages, and tells where it is. */
  function layOut({ row, name, branch }: FlyoutContent): Rect {
    label!.textContent = name ?? "";
    label!.hidden = !name;
    ground!.style.width = ground!.style.height = "";
    ground!.setAttribute("data-on", "");
    branch.setAttribute("data-flyout", "");

    const style = getComputedStyle(ground!);
    const pad = Number.parseFloat(style.paddingLeft);
    const padTop = Number.parseFloat(style.paddingTop);
    const nameHeight = name ? label!.offsetHeight : 0;
    ground!.style.width = `${Math.max(branch.offsetWidth, name ? label!.offsetWidth : 0) + pad * 2}px`;
    ground!.style.height = `${nameHeight + branch.offsetHeight + padTop * 2}px`;
    const zoom = zoomOf(root);
    const { left, top } = spotFor(row, ground!.offsetWidth * zoom, ground!.offsetHeight * zoom);
    placeAt(ground!, zoom, left, top);
    placeAt(branch, zoom, left + pad * zoom, top + (padTop + nameHeight) * zoom);
    return { left, top, width: ground!.offsetWidth, height: ground!.offsetHeight };
  }

  /** Finds the place beside a row, or below it when the links stand on top. */
  function spotFor(row: HTMLElement, width: number, height: number): Pick<Rect, "left" | "top"> {
    const at = row.getBoundingClientRect();
    const view = root.ownerDocument.documentElement;
    const isRtl = getComputedStyle(root).direction === "rtl";
    /** Keeps a length within the window. */
    const inView = (from: number, length: number, room: number): number =>
      Math.max(RIM, Math.min(from, room - length - RIM));
    if (isBelow()) {
      const left = isRtl ? at.right - width : at.left;
      return { left: inView(left, width, view.clientWidth), top: at.bottom + GAP };
    }
    const isRight = at.left + at.width / 2 < view.clientWidth / 2;
    return {
      left: isRight ? at.right + GAP_BESIDE : at.left - GAP_BESIDE - width,
      top: inView(at.top - RISE, height, view.clientHeight),
    };
  }

  /** Shows something: out of its row, from the place of the row before, or once more on its way back. */
  function show(content: FlyoutContent): void {
    const isBack = !!way && !shown && leaving === content.branch;
    const before =
      shown || leaving
        ? { box: ground!.getBoundingClientRect(), light: Number(getComputedStyle(ground!).opacity) }
        : undefined;
    for (const branch of [shown?.branch, leaving]) if (branch !== content.branch) release(branch);
    leaving = undefined;
    shown = content;
    if (isBack) return void way!.go(1);
    stop();
    const place = layOut(content);
    if (before) return moveOn(before.box, before.light, place, [label!, content.branch]);
    if (isStill(root)) return;
    way = wayOf(content.branch, content.row);
    way.go(1);
  }

  /** Measures the way of the pages between their row and where they stand; `isOut` when they are there already. */
  function wayOf(branch: HTMLElement, row: HTMLElement, isOut = false): FlyoutWay {
    const zoom = zoomOf(root);
    /** Tells where an element is, in pixels of the styles. */
    const boxOf = (element: HTMLElement): Rect => {
      const { left, top } = element.getBoundingClientRect();
      const { offsetWidth: width, offsetHeight: height } = element;
      return { left: left / zoom, top: top / zoom, width, height };
    };
    const [place, at] = [boxOf(ground!), boxOf(row)];
    const beside = place.left > at.left ? "right" : "left";
    return createFlyoutWay(
      {
        ground: ground!,
        label: label!.hidden ? undefined : label!,
        branch,
        place,
        row: at,
        side: isBelow() ? "bottom" : beside,
        isRtl: getComputedStyle(root).direction === "rtl",
        onOut: fit,
      },
      isOut,
    );
  }

  /** Moves the ground from one row to the next; its size goes along, the words change on the way. */
  function moveOn(before: DOMRect, light: number, place: Rect, inside: readonly HTMLElement[]): void {
    const zoom = zoomOf(root);
    const from = `${(before.left - place.left) / zoom}px ${(before.top - place.top) / zoom}px`;
    const size = { width: `${before.width / zoom}px`, height: `${before.height / zoom}px` };
    const end = { width: `${place.width}px`, height: `${place.height}px` };
    play(
      ground!,
      [
        { translate: from, opacity: light, ...size },
        { translate: "0 0", opacity: 1, ...end },
      ],
      MOVE,
    );
    for (const part of inside)
      play(part, [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }], MOVE);
  }

  /** Tells whether the ground is on its way between two rows, or getting taller. */
  const isShifting = (): boolean => motions.some(({ playState }) => playState === "running");

  /** Plays the end of what was shown: the pages go back into their row, or fade when they had not arrived yet. */
  function leave({ row, branch }: FlyoutContent): Animation | undefined {
    if (isStill(root)) return undefined;
    if (isShifting()) {
      stop();
      return [ground!, branch].map((part) => play(part, [{ opacity: 1 }, { opacity: 0 }], GO))[0];
    }
    if (!way?.isRunning()) {
      stop();
      way = wayOf(branch, row, true);
    }
    return way!.go(0);
  }

  /** Lets the panel go and gives its pages back. */
  function hide(isQuiet = false): void {
    const last = shown;
    if (!last) return;
    shown = undefined;
    leaving = last.branch;
    /** Takes everything off the page once it is not seen any more. */
    const end = (): void => {
      if (shown) return;
      ground!.removeAttribute("data-on");
      release(leaving);
      leaving = undefined;
      stop();
    };
    const going = isQuiet ? undefined : leave(last);
    if (going) going.onfinish = end;
    else end();
  }

  return {
    show,
    hide,
    fit,
    /** Reads where the ground is on the screen, with the way it is on. */
    box: () => ground.getBoundingClientRect(),
    /** Tells whether an element is the panel or lies in it. */
    contains: (element) => !!element && (ground.contains(element) || !!shown?.branch.contains(element)),
  };
}
