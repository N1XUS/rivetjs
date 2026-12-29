import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

/** One thing inside a part, such as a single file. */
export interface ContextItem {
  /** Tells this item from the others in its part. */
  id: string;
  /** What the row of the item is called. */
  name: string;
  /** How much room the item takes, in tokens. */
  tokens: number;
  /** Gives the item a button that takes it out, when there is an `onRemoveItem`. */
  isRemovable?: boolean;
}

/** One share of the conversation's memory, such as "Files" or "Conversation". */
export interface ContextPart {
  /** Tells this part from the others in the meter. */
  id: string;
  /** What the row of the part is called: "Files", "Conversation". */
  name: string;
  /** How much room the part takes, in tokens. @default the sum of `items` */
  tokens?: number;
  /** What the part is made of. Its row unfolds and lists them. */
  items?: readonly ContextItem[];
  /** A line under the items: "12 more, loaded when needed". */
  note?: string;
  /** Any CSS colour, for its share of the bar and its dot. @default one of four shades, in order */
  color?: string;
}

/** The numbers of the meter and what can be done with it, for a part of yours. */
export interface ContextMeterState {
  /** What takes the room, in the order of the app. */
  parts: () => readonly ContextPart[];
  /** Counts the tokens of a part: its own number, or the sum of its items. */
  tokensOf: (part: ContextPart) => number;
  /** Tokens that all parts take together. */
  used: () => number;
  /** Tokens that fit into the memory at most. */
  limit: () => number;
  /** The share that is used, from 0 to 100. */
  percent: () => number;
  /** Whether the used share has reached `warnAt`. */
  isNearlyFull: () => boolean;
  /** Whether a cleanup is running, started here or by the app. */
  isCleaning: () => boolean;
  /** Tokens left before the cleanup; undefined without `cleanupAt`. */
  left: () => number | undefined;
  /** Runs `onCleanup`, unless a cleanup is already running. */
  cleanup: () => void;
  /** Whether the panel with the details is open. */
  isOpen: () => boolean;
  /** Opens or closes the panel from code. */
  setOpen: (isOpen: boolean) => void;
}

/** The attributes of a `div`, with `class` and `children` the way our parts take them. */
export type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands inside, in place of our own. */
  children?: Content;
};
