// Stories of several people, one picture at a time. The app renders, this moves. Reads its parts by attribute:
//   [data-story-viewer] (`data-open`)      fixed to the window
//     [data-story-veil]                    behind the frame where it does not fill the window, optional
//     [data-story-mover]
//       [data-story-frame]                 role=dialog, tabindex=-1, `overflow: hidden`, `touch-action: none` (`data-held`: a finger rests)
//         [data-story-pages]
//           [data-story-page="index"]      one person (`data-loading`); there are two while one gives way to the next
//             [data-story-picture]         `data-current` on the one that shows
//             [data-story-bar]             `data-current` on the one that fills, inside an element that cuts it off
//         [data-story-labels]              whatever hides while a finger rests; any number, anywhere in the frame
// A face is `[data-story-face]` in the element `faceOf` answers, or that element.
import { animateAfter, attachDrag, clamp, directionOf, moveFocus, reducesMotion, resist, springValue, type Gesture } from "../gestures/index.tsx";
import { ariaHideOutside } from "../overlay/aria-hide-outside.ts";
import { openingOf } from "./opening.ts";

export interface StoryPlace {
  /** Which person. */
  story: number;
  /** Which of their pictures. */
  item: number;
}

export interface StoryViewerOptions {
  /** How many people. */
  storyCount: number;
  itemCount: (story: number) => number;
  /** How long a picture stays, in ms. A video without a number stays as long as it is. @default 4200 */
  durationOf?: (place: StoryPlace) => number | undefined;
  /** What a person pressed, to open from it and to go back into it. */
  faceOf: (story: number) => HTMLElement | null | undefined;
  /** Another picture. Render it before the next frame. */
  onMove: (place: StoryPlace) => void;
  /** The page of this person is needed too, or none (`undefined`). */
  onNeighbour: (story: number | undefined) => void;
  /** A person was left: by going on, or by closing. */
  onSeen?: (story: number) => void;
  /** Stopped or started with the button or the space key. */
  onPausedChange?: (isPaused: boolean) => void;
  /** It begins to close. */
  onClose?: () => void;
  /** It has closed; take it off the page. */
  onClosed?: () => void;
}

export interface StoryViewerController extends Gesture {
  readonly place: StoryPlace;
  readonly isOpen: boolean;
  readonly isPaused: boolean;
  open(story: number): void;
  close(): void;
  /** The next picture or the one before; past the ends the next person. */
  step(by: 1 | -1): void;
  setPaused(isPaused: boolean): void;
}

const STAY = 4200;
/** A finger that rests longer than this wants to look, not to go on. */
const LOOKS = 220;
/** The side for "back". */
const BACK = 0.3;
const PULLED = 90;
const FAST = 600;
/** Share of the frame a person is dragged aside, and the speed that is enough without it. */
const ASIDE = 0.22;
const FLICK = 400;
const OPEN = { stiffness: 260, damping: 28 };
const CLOSE = { stiffness: 260, damping: 31 };
/** The one that gives way moves less than the one that comes. */
const LAG = 34;

type Reason = "held" | "user" | "hidden" | "loading" | "moving";

export function attachStoryViewer(layer: HTMLElement, options: StoryViewerOptions): StoryViewerController {
  const part = (name: string): HTMLElement | null => layer.querySelector<HTMLElement>(`[data-story-${name}]`);
  const frame = part("frame")!;
  const mover = part("mover")!;
  const pages = part("pages")!;
  const veil = part("veil");
  const page = layer.ownerDocument;

  let place: StoryPlace = { story: 0, item: 0 };
  let phase: "closed" | "open" | "closing" = "closed";
  let release: (() => void)[] = [];

  /* The way out of the face. `from`: the middle of the face, in the frame; `beyond`: how far it is outside of the frame. */
  let from = { x: 0, y: 0, radius: 32 };
  let beyond = { x: 0, y: 0 };
  let size = { width: 1, height: 1, radius: 0 };
  const opening = openingOf(frame);
  const cut = springValue(0, {
    precision: 0.005,
    pose(share) {
      const left = 1 - share;
      const { x, y, radius } = from;
      const { width, height } = size;
      // The corners stay as round as the face; at the end they go out over those of the frame.
      const out = (radius - size.radius) * 0.3 * clamp((share - 0.8) * 5, 0, 1);
      const styles = [
        ...opening.pose({
          top: (y - radius) * left - out,
          right: (width - x - radius) * left - out,
          bottom: (height - y - radius) * left - out,
          left: (x - radius) * left - out,
        }),
        // Never quite 1 on the way: Chromium leaves out what lies behind something opaque, and forgets that its corners are round.
        [frame, { opacity: left ? clamp(share * 6, 0, 0.999) : 1 }],
        [pages, { transform: `translate(${(x - width / 2) * left}px, ${(y - height / 2) * left}px) scale(${1 - 0.7 * clamp(left, 0, 1)})` }],
        [mover, { transform: `translate(${beyond.x * left}px, ${beyond.y * left}px)` }],
      ] as const;
      return veil ? [...styles, [veil, { opacity: clamp(share, 0, 1) }] as const] : styles;
    },
  });
  const pull = springValue(0, {
    pose: (y) => [[frame, { transform: `translate3d(0, ${y}px, 0) scale(${1 - Math.min(300, Math.abs(y)) / 1500})` }]],
  });
  const measure = (): void => {
    const { offsetWidth: width, offsetHeight: height } = frame;
    size = { width, height, radius: Number.parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0 };
    const trigger = options.faceOf(place.story);
    if (!trigger?.isConnected) {
      from = { x: width / 2, y: height / 2, radius: 32 };
      beyond = { x: 0, y: 0 };
      return;
    }
    trigger.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
    const box = (trigger.querySelector<HTMLElement>("[data-story-face]") ?? trigger).getBoundingClientRect();
    const own = layer.getBoundingClientRect();
    const radius = Math.min(box.width, box.height) / 2;
    let x = box.left + box.width / 2 - own.left;
    let y = box.top + box.height / 2 - own.top;
    // Where the frame is at rest: in a wide window the box around it stands in the middle. Its rectangle would have the way in it.
    for (let each: HTMLElement | null = frame; each && each !== layer; each = each.offsetParent as HTMLElement | null) {
      x -= each.offsetLeft;
      y -= each.offsetTop;
    }
    from = { x: clamp(x, radius, width - radius), y: clamp(y, radius, height - radius), radius };
    beyond = { x: x - from.x, y: y - from.y };
  };

  /* From one person to the next. `slide`: 0 the one that is there, 1 the next is in its place, -1 the one before is. */
  let neighbour: number | undefined;
  /** The neighbour is on its way by itself; nobody holds it. */
  let isGoing = false;
  const pageOf = (story: number | undefined): HTMLElement | null =>
    story === undefined ? null : layer.querySelector<HTMLElement>(`[data-story-page="${story}"]`);
  const slide = springValue(0, {
    precision: 0.005,
    pose(share) {
      const side = Math.sign((neighbour ?? place.story) - place.story) * directionOf(frame);
      const way = Math.abs(share);
      const here = pageOf(place.story)!;
      const next = pageOf(neighbour);
      const gives = [here, { transform: way ? `translateX(${-side * LAG * way}%)` : "", opacity: String(1 - 0.6 * way), zIndex: "0" }] as const;
      return next ? [gives, [next, { transform: `translateX(${side * 100 * (1 - way)}%)`, opacity: "1", zIndex: "1" }] as const] : [gives];
    },
  });
  /** Runs once the page of the neighbour is there. */
  const whenThere = (run: () => void, tries = 10): void => {
    const wanted = neighbour;
    queueMicrotask(() => {
      if (neighbour !== wanted || phase !== "open") return;
      if (pageOf(wanted) || tries === 0) run();
      else requestAnimationFrame(() => neighbour === wanted && whenThere(run, tries - 1));
    });
  };
  const need = (story: number | undefined): void => {
    if (neighbour === story) return;
    neighbour = story;
    options.onNeighbour(story);
  };
  /** The neighbour is the one that is there now. */
  const arrive = (): void => {
    if (neighbour === undefined) return;
    const left = place.story;
    isGoing = false;
    slide.stop();
    const comes = pageOf(neighbour);
    place = { story: neighbour, item: 0 };
    neighbour = undefined;
    comes?.style.removeProperty("transform");
    options.onSeen?.(left);
    options.onMove(place);
    slide.set(0);
    hold("moving", false);
    show();
  };
  const goTo = (by: 1 | -1, velocity = 0): void => {
    isGoing = true;
    hold("moving", true);
    need(place.story + by);
    whenThere(() => slide.to(by, { velocity, stiffness: 260, damping: 31, onRest: arrive }));
  };
  const stay = (velocity = 0): void => {
    isGoing = false;
    slide.to(0, {
      velocity,
      stiffness: 260,
      damping: 31,
      onRest() {
        need(undefined);
        hold("moving", false);
      },
    });
  };

  /* The clock: the bar of the picture fills, then the next one comes. */
  const reasons = new Set<Reason>();
  let bar: Animation | undefined;
  let video: HTMLVideoElement | null = null;
  let turn = 0;
  const run = (): void => {
    const isRunning = phase === "open" && !reasons.size;
    if (isRunning) {
      bar?.play();
      void video?.play()?.catch(() => {});
    } else {
      bar?.pause();
      video?.pause();
    }
  };
  function hold(reason: Reason, isOn: boolean): void {
    if (reasons.has(reason) === isOn) return;
    if (isOn) reasons.add(reason);
    else reasons.delete(reason);
    if (reason === "loading") pageOf(place.story)?.toggleAttribute("data-loading", isOn);
    run();
  }
  const stopClock = (): void => {
    turn++;
    video?.pause();
    video = null;
    if (!bar) return;
    bar.onfinish = null;
    bar.cancel();
    bar = undefined;
  };
  /** The picture that `place` names has been rendered, or is about to be. */
  function show(): void {
    stopClock();
    const own = turn;
    queueMicrotask(() => {
      if (own !== turn || phase !== "open") return;
      const here = pageOf(place.story);
      const picture = here?.querySelector<HTMLElement>("[data-story-picture][data-current]");
      const fill = here?.querySelector<HTMLElement>("[data-story-bar][data-current]");
      if (!picture || !fill) return void requestAnimationFrame(() => own === turn && phase === "open" && show());
      video = picture.querySelector("video");
      const image = picture.querySelector("img");
      const isWaiting = video ? video.readyState < 1 : image !== null && !image.complete;
      hold("loading", isWaiting);
      const start = (): void => {
        if (own !== turn) return;
        hold("loading", false);
        if (video) video.currentTime = 0;
        const length = options.durationOf?.(place) ?? (video && Number.isFinite(video.duration) ? video.duration * 1000 : STAY);
        // Nothing goes on by itself for someone who asked for less motion.
        if (reducesMotion() || typeof fill.animate !== "function") return run();
        bar = fill.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: length, fill: "forwards" });
        bar.pause();
        bar.onfinish = () => step(1);
        run();
      };
      if (!isWaiting) return start();
      const loaded = video ? "loadedmetadata" : "load";
      const element = (video ?? image)!;
      element.addEventListener(loaded, start, { once: true });
      element.addEventListener("error", start, { once: true });
    });
  }

  function step(by: 1 | -1): void {
    if (phase !== "open") return;
    // Quicker than the pages: the one on its way is there.
    if (isGoing) arrive();
    const item = place.item + by;
    if (item >= 0 && item < options.itemCount(place.story)) {
      place = { ...place, item };
      options.onMove(place);
      return show();
    }
    if (place.story + by >= 0 && place.story + by < options.storyCount) return goTo(by);
    if (by > 0) return close();
    show();
  }

  const labels = (isShown: boolean): void => {
    if (reducesMotion()) return;
    for (const element of layer.querySelectorAll<HTMLElement>("[data-story-labels]")) {
      if (!element.animate) continue;
      if (isShown) animateAfter(element, 140, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
      else element.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, fill: "forwards" });
    }
  };
  function close(velocity = 0): void {
    if (phase !== "open") return;
    // It goes back into the face of the person who comes, not of the one who leaves.
    if (isGoing) arrive();
    phase = "closing";
    const last = place.story;
    turn++;
    if (bar) bar.onfinish = null;
    run();
    frame.removeAttribute("data-held");
    for (const undo of release.splice(0)) undo();
    layer.removeAttribute("data-open");
    layer.style.pointerEvents = "none";
    if (neighbour !== undefined) {
      slide.stop();
      slide.set(0);
      need(undefined);
    }
    measure();
    labels(false);
    moveFocus(options.faceOf(last));
    options.onSeen?.(last);
    options.onClose?.();
    pull.to(0, { velocity, stiffness: 260, damping: 30 });
    opening.start(size.width, size.height, from.radius);
    cut.to(0, {
      ...CLOSE,
      onRest() {
        if (phase !== "closing") return;
        phase = "closed";
        stopClock();
        options.onClosed?.();
      },
    });
  }

  /* Fingers. */
  let isSideways = false;
  let landed = 0;
  let resting: ReturnType<typeof setTimeout> | undefined;
  let base = { x: 0, y: 0 };
  const letGo = (): void => {
    clearTimeout(resting);
    frame.removeAttribute("data-held");
    hold("held", false);
  };
  const isControl = (target: EventTarget | null): boolean => target instanceof Element && target.closest("button, a[href], input, textarea, select") !== null;
  const drag = attachDrag(frame, {
    canStart: (event) => phase === "open" && !isControl(event.target),
    canDrag(x, y) {
      isSideways = Math.abs(x) > Math.abs(y);
      return true;
    },
    onStart() {
      clearTimeout(resting);
      base = { x: slide.get(), y: pull.get() };
      pull.stop();
      // Pulled down while the next person comes: that goes on under the finger.
      if (!isSideways) return;
      isGoing = false;
      slide.stop();
    },
    onMove({ x, y }) {
      if (!isSideways) {
        const way = base.y + y;
        return pull.set(way > 0 ? way : resist(way, 40));
      }
      const share = base.x - (x * directionOf(frame)) / Math.max(1, size.width);
      const by = share > 0 ? 1 : -1;
      const next = place.story + by;
      if (share !== 0 && next >= 0 && next < options.storyCount) {
        hold("moving", true);
        need(next);
        // The page may not be rendered yet: the next move finds it.
        slide.set(clamp(share, -1, 1));
      } else slide.set(0);
    },
    onEnd({ y, vx, vy, isCancelled }) {
      letGo();
      if (phase !== "open") return;
      if (!isSideways) {
        if (!isCancelled && (base.y + y > PULLED || vy > FAST)) close(vy);
        else pull.to(0, { velocity: vy, ...CLOSE });
        return;
      }
      if (neighbour === undefined) return;
      const share = slide.get();
      const by = neighbour > place.story ? 1 : -1;
      const speed = (-vx * directionOf(frame)) / Math.max(1, size.width);
      const isFast = Math.abs(vx) > FLICK;
      if (!isCancelled && (isFast ? speed * by > 0 : Math.abs(share) > ASIDE)) goTo(by, speed);
      else stay(speed);
    },
    onTap(event) {
      const isLook = performance.now() - landed > LOOKS;
      letGo();
      if (isLook || phase !== "open") return;
      const box = frame.getBoundingClientRect();
      const share = (event.clientX - box.left) / box.width;
      step((directionOf(frame) > 0 ? share : 1 - share) < BACK ? -1 : 1);
    },
  });
  /** Before the drag knows what it is. */
  const onDown = (event: PointerEvent): void => {
    if (phase !== "open" || event.button !== 0 || !event.isPrimary || isControl(event.target)) return;
    landed = performance.now();
    hold("held", true);
    clearTimeout(resting);
    resting = setTimeout(() => frame.setAttribute("data-held", ""), LOOKS);
  };
  const onUp = (event: PointerEvent): void => {
    if (event.isPrimary) letGo();
  };

  const setPaused = (isPaused: boolean): void => {
    if (reasons.has("user") === isPaused) return;
    hold("user", isPaused);
    options.onPausedChange?.(isPaused);
  };
  const onKey = (event: KeyboardEvent): void => {
    const next = directionOf(frame) > 0 ? "ArrowRight" : "ArrowLeft";
    if (event.key === "Escape") close();
    else if (event.key === "ArrowRight" || event.key === "ArrowLeft") step(event.key === next ? 1 : -1);
    else if (event.key === " " && !isControl(event.target)) setPaused(!reasons.has("user"));
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  const onVisible = (): void => hold("hidden", page.hidden);
  const still = (event: Event): void => event.preventDefault();

  const self: StoryViewerController = {
    get place() {
      return place;
    },
    get isOpen() {
      return phase === "open";
    },
    get isPaused() {
      return reasons.has("user");
    },
    open(story) {
      if (phase === "open") return;
      const isBack = phase === "closing" && story === place.story;
      phase = "open";
      reasons.clear();
      if (!isBack) {
        place = { story, item: 0 };
        options.onMove(place);
        pull.set(0);
      }
      slide.set(0);
      measure();
      if (!isBack) {
        opening.start(size.width, size.height, from.radius);
        cut.set(0);
      }
      layer.setAttribute("data-open", "");
      layer.style.pointerEvents = "auto";
      for (const element of layer.querySelectorAll<HTMLElement>("[data-story-labels]"))
        for (const animation of element.getAnimations?.() ?? []) animation.cancel();
      labels(true);
      cut.to(1, { ...OPEN, onRest: opening.stop });
      if (isBack) pull.to(0, CLOSE);
      page.addEventListener("keydown", onKey, true);
      page.addEventListener("visibilitychange", onVisible);
      layer.addEventListener("wheel", still, { passive: false });
      const undo = ariaHideOutside([layer], { shouldUseInert: true });
      release = [
        undo,
        () => {
          page.removeEventListener("keydown", onKey, true);
          page.removeEventListener("visibilitychange", onVisible);
          layer.removeEventListener("wheel", still);
        },
      ];
      moveFocus(frame);
      onVisible();
      show();
    },
    close: () => close(),
    step,
    setPaused,
    press(event) {
      onDown(event);
      drag.press(event);
    },
    cancel() {
      drag.cancel();
      letGo();
    },
    destroy() {
      clearTimeout(resting);
      phase = "closed";
      stopClock();
      drag.destroy();
      frame.removeEventListener("pointerdown", onDown);
      frame.removeEventListener("pointerup", onUp);
      frame.removeEventListener("pointercancel", onUp);
      for (const undo of release.splice(0)) undo();
      for (const value of [cut, pull, slide]) value.stop();
    },
  };
  frame.addEventListener("pointerdown", onDown);
  frame.addEventListener("pointerup", onUp);
  frame.addEventListener("pointercancel", onUp);
  return self;
}
