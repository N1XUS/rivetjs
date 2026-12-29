import { holderOf, moveFocus, reducesMotion } from "../gestures/index.tsx";
import { firstControl, playLinesIn, playLinesOut, readLines } from "./card-lines.ts";
import type { SeenLines } from "./card-lines.ts";
import { playColors, playFades, readLooks } from "./fades.ts";
import type { Looks } from "./fades.ts";
import { createFlight } from "./flight.ts";
import { attachLoaderLine } from "./loader.ts";
import type { MorphParts } from "./parts.ts";
import { createProgressBar } from "./progress-bar.ts";
import type { Piece } from "./progress-bar.ts";
import type { Pull } from "./pull.ts";
import { readRest } from "./rest.ts";
import type { Part, Rest } from "./rest.ts";
import { holdCard, holdShape, playShape, releaseShape } from "./shape-frames.ts";
import { createSprings, RATE } from "./springs.ts";
import type { Leg } from "./springs.ts";
import { fadesOf, springsOf, TICK_AT, wordTimingOf } from "./timings.ts";
import type { Change } from "./timings.ts";
import type { MorphButtonOptions, MorphButtonStatus } from "./types.ts";
import { createWords } from "./words.ts";

/** What is on the screen when a change begins. */
interface Seen {
  /** The piece that travels along the bar while nobody knows how much is done. */
  piece: Piece | undefined;
  /** The transform of that piece, to hold it still. */
  pieceTransform: string | undefined;
  /** Frames since the last change began. */
  frame: number;
  /** Where the springs have everything. */
  now: Rest;
  /** The lines of an open card, or of one that is still leaving. */
  lines: SeenLines;
  /** The width of the card, as a style. */
  cardWidth: string;
  /** How the parts look that fade. */
  looks: Looks;
}

/** The parts that go from 0 to 1 instead of pixels. */
const SHARES: readonly Part[] = ["zoom", "photo", "disc", "tick", "bar"];
/** Narrower by more than this counts as a shorter word, in pixels. */
const SHORTER_BY = 12;
/** The line of the loader starts when the shape is nearly closed, in ms. */
const LINE_AT = 80;

/** The status of an attached button and the way from one to the next, see `createMorph`. */
export type Morph = ReturnType<typeof createMorph>;

/**
 * Changes the button from one status to the next. A change reads what is on the screen, sets the status, reads where the CSS has
 * everything now, and plays springs between the two. It may begin at any moment of the last one, from its places and speeds.
 */
export function createMorph(parts: MorphParts, options: MorphButtonOptions, pull: Pull) {
  const { root, button, shape, card, fill, loader } = parts;
  /** Tells whether nothing may move here. */
  const isStill = (): boolean => typeof shape.animate !== "function" || reducesMotion();
  /** Writes how much is done, as the app says or in percent. */
  const format = (percent: number): string => options.format?.(percent) ?? `${Math.round(percent)}%`;

  const line = loader ? attachLoaderLine(loader) : undefined;
  const words = createWords(parts.words, () => options.textAnimation);
  const progress = createProgressBar(parts, { format, isStill });
  const flight = createFlight();
  let status = (root.dataset.status ?? "idle") as MorphButtonStatus;
  let rest = readRest(parts, options, status);
  /** Whether the window got another size during a change, after `rest` was read. */
  let isRestOld = false;
  const springs = createSprings<Part>(rest, SHARES);

  /** Reads again where everything rests, and puts the springs there. */
  const measure = (): void => {
    isRestOld = false;
    rest = readRest(parts, options, status);
    springs.set(rest);
  };

  /** Ends the change: nothing moves any more, only the CSS of the status is left. */
  const land = (): void => {
    flight.clear();
    releaseShape(parts);
    delete root.dataset.moving;
    delete root.dataset.leaving;
    card.inert = false;
    if (isRestOld) measure();
    else springs.set(rest);
    // The label may have changed on the way.
    if (status !== "idle") words.put(parts.wordOf(status));
  };

  /** Tells whether words and line are done too: they may take longer than the shape. */
  const isSaid = (): boolean =>
    !parts.words.querySelector("[data-text-stage]") && loader?.getAttribute("data-loader-line") !== "move";

  /** Lets the springs go on from where a finger has pulled the card. */
  const takeOverPull = (): void => {
    const pulled = pull.take();
    if (!pulled.y && pulled.zoom === 1) return;
    const { y } = springs.read(flight.frame());
    springs.set({ y: y + pulled.y, zoom: pulled.zoom }, { y: pulled.speed });
  };

  /** Reads all that is on the screen, before the status is set. */
  const readScreen = (): Seen => {
    const piece = progress.readPiece();
    const pieceTransform = piece && getComputedStyle(fill!).transform;
    if (!flight.isRunning()) {
      measure();
      if (status === "idle") words.put(parts.wordOf("idle"));
    }
    words.hold();
    takeOverPull();
    const frame = flight.frame();
    const hasLines = status === "card" || root.dataset.leaving !== undefined;
    return {
      piece,
      pieceTransform,
      frame,
      now: springs.read(frame),
      lines: hasLines ? readLines(parts) : new Map(),
      cardWidth: getComputedStyle(card).width,
      looks: readLooks(parts),
    };
  };

  /** Ends the last change where it is, sets the status and reads where its CSS has everything. */
  const enter = (next: MorphButtonStatus, piece: Piece | undefined): void => {
    flight.clear();
    releaseShape(parts);
    status = next;
    root.dataset.status = next;
    delete root.dataset.moving;
    delete root.dataset.leaving;
    card.inert = next !== "card";
    if (next === "done") progress.fillUp(piece);
    else if (next === "failed" || next === "idle") progress.empty();
    rest = readRest(parts, options, status);
  };

  /** Moves the line of the loader. Returns when it leaves its circle for the check, in ms. */
  const moveLine = (next: MorphButtonStatus): number => {
    if (next === "pending") line?.spin(LINE_AT);
    else if (next === "done" && parts.isLineDrawn()) return line?.land() ?? 0;
    else line?.leave();
    return 0;
  };

  /** Takes the focus into the card, or back to the button. */
  const passFocus = (from: MorphButtonStatus, next: MorphButtonStatus): void => {
    if (next === "card") moveFocus(firstControl(parts));
    else if (from === "card") moveFocus(button);
  };

  /** Shows the new status at once. Only the colors take their time. */
  const jump = (word: string, looks: Looks): void => {
    words.putAlone(word);
    springs.set(rest);
    card.inert = false;
    playColors(parts, looks);
  };

  /** Changes the word, for a check that is drawn when its line leaves the circle. */
  const changeWord = (change: Change, word: string): void => {
    const timing = wordTimingOf(change, parts.photo !== null);
    if (change.next === "done" && !change.isBar)
      flight.later(change.lands, () => words.changeTo(word, timing));
    else words.changeTo(word, timing);
  };

  /** Moves the lines of a card that opens or closes, and keeps its width. Returns when the last one is there, in ms. */
  const moveLines = (next: MorphButtonStatus, { lines, cardWidth }: Seen): number => {
    if (next === "card") {
      const longest = playLinesIn(flight, parts, lines);
      holdCard(parts, getComputedStyle(card).width);
      return longest;
    }
    if (!lines.size) return 0;
    root.dataset.leaving = "";
    playLinesOut(flight, parts, lines);
    holdCard(parts, cardWidth);
    return 0;
  };

  /** Plans the springs from what was seen to the new rest, and plays them. */
  const moveShape = (change: Change, { frame, now }: Seen, atLeast: number): void => {
    const legs: Partial<Record<Part, Leg>> = {};
    for (const [part, spring] of Object.entries(springsOf(change, now.w - rest.w > SHORTER_BY))) {
      legs[part as Part] = { to: rest[part as Part], ...spring };
    }
    const count = springs.plan(frame, legs, Math.ceil((atLeast * RATE) / 1000));
    const steps = Array.from({ length: count + 1 }, (_, i) => springs.read(i));
    flight.follow(playShape(flight, parts, steps, rest), isSaid, land);
  };

  /** Plays everything that changes between what was seen and the new rest. */
  const play = (change: Change, word: string, seen: Seen): void => {
    const { next, isBar } = change;
    changeWord(change, word);
    const isGivenUp = next === "failed" || next === "idle";
    if (seen.pieceTransform && isGivenUp) {
      const still = { transform: seen.pieceTransform };
      flight.play(fill, [still, still], { duration: 1 });
    }
    const isCovered = next === "card" && isBar && seen.now.disc > 0.9;
    const faded = playFades(flight, parts, seen.looks, fadesOf(change, isCovered));
    const arrived = moveLines(next, seen);
    holdShape(parts, rest);
    root.dataset.moving = "";
    moveShape(change, seen, Math.max(faded, arrived));
  };

  return {
    progress,

    /** What the button shows, or is on its way to. */
    status: (): MorphButtonStatus => status,
    /** Tells whether a change is under way. */
    isMoving: flight.isRunning,

    /** Changes the status. Returns the milliseconds until the answer can be seen. */
    go(next: MorphButtonStatus): number {
      const from = status;
      const word = parts.wordOf(next);
      if (next === from) {
        // The label may be another one while the status stays.
        if (next !== "idle" && !flight.isRunning()) words.put(word);
        return 0;
      }
      const isInstant = isStill() || !root.isConnected;
      const focused = holderOf(root.ownerDocument);
      const hadFocus = focused !== null && root.contains(focused);

      const seen = readScreen();
      enter(next, seen.piece);
      const lands = moveLine(next);
      if (hadFocus) passFocus(from, next);
      if (isInstant) {
        jump(word, seen.looks);
        return 0;
      }
      const isBar = parts.isBar();
      play({ from, next, isBar, lands }, word, seen);
      if (next !== "done") return 0;
      return isBar ? TICK_AT : lands;
    },

    /** Reads the sizes again after the window changed. At rest in the button there is nothing to correct. */
    resize(): void {
      if (flight.isRunning()) isRestOld = true;
      else if (status !== "idle") measure();
    },

    /** The share of the card the button has, at most 1. */
    smallest: (): number =>
      Math.min(1, Math.max(button.offsetWidth / (rest.w || 1), button.offsetHeight / (rest.h || 1))),

    /** Ends every motion where the status wants it. */
    destroy(): void {
      land();
      pull.destroy();
      line?.destroy();
      words.destroy();
      progress.destroy();
    },
  };
}
