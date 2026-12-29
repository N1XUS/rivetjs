import { createContext } from "@rivetjs/reactivity";

import type { TagMarks } from "./keys.ts";
import { selectedTagsVariants } from "../../../styles/src/components/selected-tags/index.ts";

/** One chosen option, whichever field it was chosen in. */
export interface ChosenItem {
  /** The `id` of the option. */
  readonly key: string | number;
  /** Its words without markup, as typing finds it. */
  readonly textValue: string;
  /** Your data behind the option, or null when it was written by hand. */
  readonly value: unknown;
}

/** What a field tells its tags, so that the same tags work in all of them. */
export interface TagSource {
  /** Everything that is chosen, the first one first. */
  items(): readonly ChosenItem[];
  /** Takes one of them out again. */
  remove(key: string | number, event?: Event): void;
  /** Tags get a cross. Not where the whole field is one button. */
  hasCross: boolean;
  /** Tells whether the field takes no input at the moment. */
  isDisabled(): boolean;
  /** What the next key works on, and the way for the keys to find the tags. */
  marks: TagMarks | undefined;
  /** Opens the list with nothing but what is chosen. `count` is the counter that was pressed, null for a key. */
  showChosen(labels: SelectedTagsLabels | undefined, count: Element | null): void;
  /** The list opens as soon as the field is pressed down, not with the click. */
  opensOnPress?: boolean;
}

/** What the tags say to a screen reader, in your language. */
export interface SelectedTagsLabels {
  /** Name of the button that takes a tag out. */
  remove?: (text: string) => string;
  /** Name of the whole row, and the title of the list when it shows only what is chosen. */
  chosen?: string;
  /** The button in that list that brings back all options. */
  showAll?: string;
  /** Said when the arrows or Backspace mark a tag. */
  marked?: (text: string) => string;
  /** Said when a key has taken a tag out. */
  removed?: (text: string) => string;
  /** Said when the arrows reach the counter. */
  showChosen?: string;
}

/** One tag, for a function that draws it. Everything that can change is a function. */
export interface SelectedTagState<T = unknown> {
  /** The `id` of the option. */
  readonly key: string | number;
  /** The words of the option. */
  text(): string;
  /** Your data behind the option, or null when it was written by hand. */
  value(): T | null;
  /** Its place among the chosen ones, from 0. */
  index(): number;
  /** Tells whether the next Backspace takes it out. */
  isMarked(): boolean;
  /** Tells whether a press can take it out. */
  isRemovable(): boolean;
  /** Takes it out of the field. */
  remove(event?: Event): void;
}

/** The counter, for a function that draws it. */
export interface SelectedTagsCountState {
  /** How many are folded when this counter is seen. */
  hidden(): number;
  /** How many are chosen in all. */
  total(): number;
  /** Tells whether Enter opens the list of what is chosen. */
  isMarked(): boolean;
}

/** The list shows these options only. */
export interface ChosenOnly {
  /** The options that were chosen when the counter was pressed. */
  readonly keys: ReadonlySet<string | number>;
  /** The words for the title of the list. */
  readonly labels: SelectedTagsLabels | undefined;
}

/** What the parts of a tag need to know about it. */
interface TagContextValue {
  /** The tag they stand in. */
  readonly tag: SelectedTagState;
  /** The words the app gave to the row. */
  readonly labels: SelectedTagsLabels | undefined;
}

/** Hands the tag to its parts, and to components of the app inside it. */
export const TagContext = createContext<TagContextValue | null>(null);

/** Hands the numbers to the counter. */
export const CountContext = createContext<SelectedTagsCountState | null>(null);

/** Class names of all parts, worked out once. */
export const SLOTS = selectedTagsVariants();
