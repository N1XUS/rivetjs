import { createContext, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { ContextMeterLabels } from "./labels.ts";
import type { ContextItem, ContextMeterState, ContextPart } from "./types.ts";

/** Stands for the room that is left, where the other parts have their id. */
export const FREE = "free";

/** What the root shares with its parts, more than an app gets. */
export interface ContextMeterContextValue {
  /** The numbers and actions that an app can use too. */
  meter: ContextMeterState;
  /** Finds a part by its id, undefined when the app took it away. */
  partOf: (id: string) => ContextPart | undefined;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof ContextMeterLabels>(key: K) => ContextMeterLabels[K];
  /** Writes tokens as a short text, such as 124K. */
  tokensText: (tokens: number) => string;
  /** Writes a share from 0 to 100 in the language of the page. */
  percentText: (percent: number) => string;
  /** Tokens the last cleanup gave back, as long as that is being said. */
  freed: () => number | undefined;
  /** Where in the bar the cleanup starts, from 0 to 100. */
  markAt: () => number | undefined;
  /** Whether the app gave a cleanup, which needs a button. */
  hasCleanup: () => boolean;
  /** Asks the app to take an item out; undefined when it cannot. */
  remove: ((part: ContextPart, item: ContextItem) => void) | undefined;
  /** Id of the part whose row is pointed at; the bar dims the others. */
  pointedPart: Signal<string | undefined>;
}

export const ContextMeterContext = createContext<ContextMeterContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useMeter = (part: string): ContextMeterContextValue => {
  const context = useContext(ContextMeterContext);
  if (!context) throw new Error(`${part} outside ContextMeter`);
  return context;
};

/** The numbers and the cleanup, for a component of yours inside `ContextMeter`. */
export const useContextMeter = (): ContextMeterState => useMeter("useContextMeter").meter;
