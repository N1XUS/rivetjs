import { ghostOf } from "./ghost.ts";
import { partIn, wordsIn, type RuleParts } from "./parts.ts";

/** An element as it was seen before a change. */
export interface Seen {
  /** Where it was on the screen. */
  box: DOMRect;
  /** What it said, as plain text. */
  text: string;
  /** A picture of it, for the way out. */
  ghost: HTMLElement;
}

/** The option that was chosen, which flies into the sentence. */
export interface Chosen {
  /** The slot it is for. */
  slot: string;
  /** Where the option was on the screen. */
  box: DOMRect;
  /** Where the words in it were. */
  words: DOMRect;
}

/** All that was seen before a change, also halfway through an earlier one. */
export interface Before {
  /** The words and slots, by their key. */
  words: Map<string, Seen>;
  /** The slot that was open. */
  openSlot: string | null;
  /** What stood in the open list. */
  list: Seen[];
  /** Where the part was that stands there while nothing is open. */
  rest: DOMRect | undefined;
  /** How high the stage was, in pixels. */
  height: number;
  /** Where the stage was on the screen. */
  origin: DOMRect;
  /** The option that was chosen, if that is why it changes. */
  chosen: Chosen | undefined;
}

/** All that is there after a change, without any motion on it. */
export interface After {
  /** What has a height that follows the rest. */
  stage: HTMLElement;
  /** How high the stage is now, in pixels. */
  height: number;
  /** How far the page itself has moved, in pixels. */
  shift: number;
  /** The words and slots, each with its place. */
  words: (readonly [word: HTMLElement, box: DOMRect])[];
  /** The slot that is open now. */
  openSlot: string | null;
  /** What came with a list that was not open before, each with its place. */
  list: (readonly [piece: HTMLElement, box: DOMRect])[];
  /** What stands there while nothing is open. */
  rest: HTMLElement | null;
  /** Where that is on the screen. */
  restBox: DOMRect | undefined;
  /** Where the words of the chosen option land. */
  goal: DOMRect | undefined;
}

/** Looks at the sentence before it changes. */
export function lookBefore(parts: RuleParts, stage: HTMLElement, chosen: Chosen | undefined): Before {
  const origin = stage.getBoundingClientRect();
  /** Remembers an element as it is now. */
  const see = (element: HTMLElement): Seen => {
    const box = element.getBoundingClientRect();
    return { box, text: element.textContent ?? "", ghost: ghostOf(element, box, origin) };
  };
  return {
    words: new Map(parts.words().map((word) => [word.getAttribute("data-rule-word")!, see(word)])),
    openSlot: parts.openSlot(),
    list: parts.pieces(parts.find("options")).map(see),
    rest: parts.find("rest")?.getBoundingClientRect(),
    height: stage.offsetHeight,
    origin,
    chosen,
  };
}

/** Looks at the sentence after it changed. All of it is read before anything moves: the height of the stage may carry the page with it. */
export function lookAfter(parts: RuleParts, stage: HTMLElement, before: Before): After {
  /** Gives an element together with its place. */
  const place = (element: HTMLElement) => [element, element.getBoundingClientRect()] as const;
  const { chosen } = before;
  const shift = stage.getBoundingClientRect().top - before.origin.top;
  const words = parts.words().map(place);
  const openSlot = parts.openSlot();
  const rest = parts.find("rest");
  const landing = chosen && parts.slot(chosen.slot);
  const value = landing && partIn(landing, "value");
  return {
    stage,
    height: stage.offsetHeight,
    shift,
    words,
    openSlot,
    list: openSlot === before.openSlot ? [] : parts.pieces(parts.find("options")).map(place),
    rest,
    restBox: rest?.getBoundingClientRect(),
    goal: value ? wordsIn(value) : undefined,
  };
}
