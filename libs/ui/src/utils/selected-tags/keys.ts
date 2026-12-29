import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { ChosenItem, SelectedTagsLabels, TagSource } from "./context.ts";

/** Stands for the counter where otherwise the key of a tag stands. */
export const COUNTER = Symbol();

/** What the next key works on: a tag by its key, the counter, or nothing. */
export type Marked = string | number | typeof COUNTER | null;

/** The row of tags that stands in the field at the moment. */
interface TagRow {
  /** Gives the element of the row, to see which tags have room. */
  element(): HTMLElement | null | undefined;
  /** The field the options were chosen in. */
  source: TagSource;
  /** The words the app gave for a screen reader. */
  labels(): SelectedTagsLabels | undefined;
}

/** Connects the keys pressed in a field with the tags it shows. The focus never leaves the field. */
export interface TagMarks {
  /** Holds what the next key works on. */
  readonly marked: Signal<Marked>;
  /** The row to work on, or null while the field shows no tags. */
  row: TagRow | null;
  /** Lets the mark go when the focus leaves the field. */
  onLeave(event: Event): void;
}

/** The one prop of a field that tells how many options it takes. */
interface SelectionModeProp {
  /** `"multiple"` in a field that takes several options. */
  selectionMode?: string;
}

/** Tells whether several options can be chosen in the field with these props. */
export const takesSeveral = (props: object): boolean => (props as SelectionModeProp).selectionMode === "multiple";

/** Makes what a field with several options needs for its keys. */
export function createTagMarks(): TagMarks {
  const marked = signal<Marked>(null);
  return {
    marked,
    row: null,
    /** Lets the mark go once the focus is really elsewhere. */
    onLeave(event) {
      const left = event.target as HTMLElement;
      // A list that changes can report a loss of focus that did not happen.
      if (left.ownerDocument.activeElement !== left) marked.set(null);
    },
  };
}

/** One key press with everything a step needs to know. */
interface TagPress {
  /** The marks of the field. */
  marks: TagMarks;
  /** The row the marks are in. */
  row: TagRow;
  /** What is chosen, the first one first. */
  items: readonly ChosenItem[];
  /** The place of the marked tag, or -1. */
  at: number;
  /** The key press as the browser gave it. */
  event: KeyboardEvent;
}

/** What a key does with the tags. */
type TagStep = (press: TagPress) => void;

/** Says something to a screen reader. Loaded with the first key that needs it. */
const say = (words: string): void => void import("@rivetjs/cdk/live-announcer").then(({ announce }) => announce(words));

/** Marks a tag, the counter or nothing, and says what it is. */
function mark({ marks, row, items, event }: TagPress, next: Marked): void {
  marks.marked.set(next);
  if (next === null) return;
  event.target!.addEventListener("focusout", marks.onLeave);
  const labels = row.labels();
  const text = items.find(({ key }) => key === next)?.textValue;
  if (text !== undefined) say(labels?.marked?.(text) ?? `${text}, press Backspace to remove`);
  else say(labels?.showChosen ?? "Show selected, press Enter");
}

/** Tells whether the tag stands in the line, not folded away. */
function hasRoom(row: TagRow, { key }: ChosenItem): boolean {
  const own = row.element()!;
  // In a ComboBox the tags share the line with the input, and their row has no box of its own.
  const line = own.getClientRects().length > 0 ? own : own.parentElement!;
  const tags = [...own.querySelectorAll<HTMLElement>("[data-fold-item]")];
  const tag = tags.find((one) => one.dataset.foldItem === `${typeof key}:${key}`);
  if (!tag) return false;
  const { top, bottom } = line.getBoundingClientRect();
  const box = tag.getBoundingClientRect();
  return box.top >= top - 1 && box.bottom <= bottom + 1;
}

/** One tag further away from the typed words; behind the last one that is seen stands the counter. */
const goBack: TagStep = (press) => {
  const { marks, row, items, at } = press;
  if (untrack(marks.marked) === COUNTER || at === 0) return;
  const older = items[at < 0 ? items.length - 1 : at - 1]!;
  mark(press, hasRoom(row, older) ? older.key : COUNTER);
};

/** One tag closer to the typed words, and from the newest one back to them. */
const goForth: TagStep = (press) => {
  const { marks, row, items, at } = press;
  const isOnCounter = untrack(marks.marked) === COUNTER;
  const newer = isOnCounter ? items.find((item) => hasRoom(row, item)) : items[at + 1];
  mark(press, newer?.key ?? null);
};

/** Takes the marked tag out; the next newer one is marked in its place. Without a mark it only marks the newest. */
const erase: TagStep = (press) => {
  const { row, items, at, event } = press;
  // A key held down empties the words, not the tags behind them.
  if (event.repeat) return;
  if (at < 0) return mark(press, items.at(-1)!.key);
  const { key, textValue } = items[at]!;
  row.source.remove(key, event);
  press.marks.marked.set(items[at + 1]?.key ?? null);
  say(row.labels()?.removed?.(textValue) ?? `${textValue} removed`);
};

/** Opens the list with nothing but what is chosen. */
const openChosen: TagStep = ({ marks, row }) => {
  marks.marked.set(null);
  row.source.showChosen(row.labels(), null);
};

/** Lets the mark go. A dialog around the field stays open. */
const letGo: TagStep = ({ marks, event }) => {
  event.stopPropagation();
  marks.marked.set(null);
};

/** Tells whether the caret stands before all words, so that a key can go on to the tags. */
function isBeforeWords(target: EventTarget | null): boolean {
  const field = target as HTMLInputElement;
  return field.tagName !== "INPUT" || (field.selectionStart === 0 && field.selectionEnd === 0);
}

/** What the keys do on a marked tag. */
const ON_TAG: Record<string, TagStep> = { Backspace: erase, Delete: erase, Escape: letGo };
/** What the keys do on the marked counter. */
const ON_COUNTER: Record<string, TagStep> = { Enter: openChosen, Escape: letGo };

/** Tells whether another key is held, so that the press means something else. */
const hasModifier = (event: KeyboardEvent): boolean => event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;

/** Finds what a key does now, or null when it is not for the tags. */
function stepFor({ marks, row, event }: TagPress): TagStep | null {
  if (hasModifier(event)) return null;
  const { key, target } = event;
  const marked = untrack(marks.marked);
  const isRtl = getComputedStyle(row.element()!).direction === "rtl";
  if (key === (isRtl ? "ArrowRight" : "ArrowLeft")) return isBeforeWords(target) ? goBack : null;
  if (marked === null) return key === "Backspace" && !(target as HTMLInputElement).value ? erase : null;
  if (key === (isRtl ? "ArrowLeft" : "ArrowRight")) return goForth;
  return (marked === COUNTER ? ON_COUNTER : ON_TAG)[key] ?? null;
}

/**
 * Gives a key pressed in the field to its tags: the arrows walk, Backspace and Delete take out, Enter on the
 * counter opens what is chosen. Any other key lets the mark go. Returns whether the key was for the tags.
 */
export function pressTagKey(marks: TagMarks | undefined, event: KeyboardEvent): boolean {
  const row = marks?.row;
  if (!row?.element()) return false;
  const items = untrack(() => row.source.items());
  const marked = untrack(marks!.marked);
  const press = { marks: marks!, row, items, at: items.findIndex(({ key }) => key === marked), event };
  const step = items.length > 0 && !untrack(row.source.isDisabled) ? stepFor(press) : null;
  if (step) {
    event.preventDefault();
    step(press);
  } else marks!.marked.set(null);
  return step !== null;
}
