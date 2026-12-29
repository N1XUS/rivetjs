import { holderOf, isEditable, moveFocus, springValue } from "../gestures/index.tsx";
import { createClock } from "./clock.ts";
import { CLOSE, createFaceFlight } from "./face-flight.ts";
import { createFingers } from "./fingers.ts";
import { hideLabels, showLabels } from "./labels.ts";
import { holdPage } from "./open-page.ts";
import { createParts } from "./parts.ts";
import { createSlide } from "./slide.ts";
import type { StoryPlace, StoryViewerController, StoryViewerOptions } from "./types.ts";

/** The pull of a finger ends softer than the way into the face. */
const PULL_BACK = { stiffness: 260, damping: 30 };

/** Stories of several people, one picture at a time. The app draws, this moves. Its parts are listed in CLAUDE.md. */
export function attachStoryViewer(layer: HTMLElement, options: StoryViewerOptions): StoryViewerController {
  const parts = createParts(layer);
  const { frame } = parts;
  const document = layer.ownerDocument;

  let place: StoryPlace = { story: 0, item: 0 };
  let phase: "closed" | "open" | "closing" = "closed";
  /** Had the focus before; gets it back when there is no face to go into. */
  let opener: HTMLElement | null = null;
  let releasePage: (() => void) | undefined;

  /** Tells whether the viewer is open and not on its way back. */
  const isOpen = (): boolean => phase === "open";
  /** Tells whether somebody writes in a field of the frame. */
  const isTyping = (): boolean =>
    frame.contains(document.activeElement) && isEditable(document.activeElement);

  /* What moves ------------------------------------------------------------------------------------ */

  const flight = createFaceFlight(layer, parts);
  const pull = springValue(0, { pose: (y) => [[frame, { transform: pulledDown(y) }]] });
  const clock = createClock(parts, {
    durationOf: (at) => options.durationOf?.(at),
    isOpen,
    isTyping,
    place: () => place,
    onTimeUp: () => step(1),
  });
  const slide = createSlide(parts, {
    isOpen,
    storyCount: () => options.storyCount,
    current: () => place.story,
    width: flight.width,
    onNeighbour: (story) => options.onNeighbour(story),
    onMoving: (isMoving) => clock.hold("moving", isMoving),
    onArrive: changePerson,
  });
  const fingers = createFingers(frame, { clock, slide, pull, isOpen, isTyping, step, close });

  /* Open and close -------------------------------------------------------------------------------- */

  /** Opens at a person, turns around on the way back, or goes on to that person when open. */
  function open(story: number): void {
    if (phase === "open") return goToPerson(story);
    if (phase === "closed") opener = holderOf(document);
    const isReturning = phase === "closing" && story === place.story;
    phase = "open";
    clock.forgetReasons();
    if (!isReturning) {
      showItem({ story, item: 0 });
      pull.set(0);
    }
    slide.reset();
    flight.measure(options.faceOf(story));

    layer.setAttribute("data-open", "");
    layer.style.pointerEvents = "auto";
    showLabels(layer);
    if (isReturning) {
      flight.reopen();
      pull.to(0, CLOSE);
    } else flight.open();

    releasePage = holdPage(layer, frame, {
      close: () => close(),
      step,
      togglePaused: () => setPaused(!clock.isPaused()),
      onVisibility,
    });
    moveFocus(frame);
    onVisibility();
    clock.start();
  }

  /** Takes the frame back into the face of the person in sight. */
  function close(velocity = 0): void {
    if (phase !== "open") return;
    // It goes back into the face of the person who comes, not of the one who leaves.
    slide.finish();
    phase = "closing";
    fingers.dropDrag();
    clock.freeze();
    frame.removeAttribute("data-held");
    letGoOfPage();
    layer.removeAttribute("data-open");
    layer.style.pointerEvents = "none";
    slide.dropNeighbour();

    const { story } = place;
    flight.measure(options.faceOf(story));
    hideLabels(layer);
    moveFocus(options.faceOf(story) ?? opener);
    options.onSeen?.(story);
    options.onClose?.();
    pull.to(0, { velocity, ...PULL_BACK });
    flight.close(onClosed);
  }

  /** Tells the app that the viewer is gone, unless it was opened again. */
  function onClosed(): void {
    if (phase !== "closing") return;
    phase = "closed";
    clock.stop();
    options.onClosed?.();
  }

  /** Gives the rest of the page back to the person. */
  function letGoOfPage(): void {
    releasePage?.();
    releasePage = undefined;
  }

  /* From picture to picture ----------------------------------------------------------------------- */

  /** Goes to the next picture or the one before; past the ends to the next person, and after the last one it closes. */
  function step(by: 1 | -1): void {
    if (phase !== "open") return;
    // Quicker than the pages: the one on its way is there.
    slide.finish();
    const item = place.item + by;
    if (item >= 0 && item < options.itemCount(place.story)) {
      showItem({ ...place, item });
      return clock.start();
    }
    const story = place.story + by;
    if (story >= 0 && story < options.storyCount) return slide.goTo(story);
    if (by > 0) return close();
    clock.start();
  }

  /** Goes to any person while the viewer is open. */
  function goToPerson(story: number): void {
    slide.finish();
    if (story === place.story) return;
    fingers.dropDrag();
    slide.goTo(story);
  }

  /** Takes over from the person who was left, after the next one has come. */
  function changePerson(story: number): void {
    const left = place.story;
    place = { story, item: 0 };
    options.onSeen?.(left);
    options.onMove(place);
    clock.hold("moving", false);
    clock.start();
  }

  /** Lets the app draw another picture. */
  function showItem(next: StoryPlace): void {
    place = next;
    options.onMove(place);
  }

  /* What stops the clock -------------------------------------------------------------------------- */

  /** Stops the clock for a person who asked, or lets it run again. */
  function setPaused(isPaused: boolean): void {
    if (clock.isPaused() === isPaused) return;
    clock.hold("user", isPaused);
    options.onPausedChange?.(isPaused);
  }

  /** Stops the clock while the page is in the background. */
  function onVisibility(): void {
    clock.hold("hidden", document.hidden);
  }

  /** Stops the clock while a field of the frame has the focus. */
  function onFocus(event: FocusEvent): void {
    clock.hold("typing", event.type === "focusin" && isEditable(event.target));
  }

  frame.addEventListener("focusin", onFocus);
  frame.addEventListener("focusout", onFocus);

  const controller: StoryViewerController = {
    get place() {
      return place;
    },
    get isOpen() {
      return isOpen();
    },
    get isPaused() {
      return clock.isPaused();
    },
    open,
    close: () => close(),
    step,
    setPaused,
    press: fingers.press,
    cancel: fingers.cancel,
    destroy() {
      phase = "closed";
      clock.stop();
      fingers.destroy();
      frame.removeEventListener("focusin", onFocus);
      frame.removeEventListener("focusout", onFocus);
      letGoOfPage();
      flight.destroy();
      pull.stop();
      slide.destroy();
    },
  };
  return controller;
}

/** Moves the frame with a finger and makes it a little smaller the further it is pulled. */
const pulledDown = (y: number): string =>
  `translate3d(0, ${y}px, 0) scale(${1 - Math.min(300, Math.abs(y)) / 1500})`;
