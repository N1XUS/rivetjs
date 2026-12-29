/** Where a person wants to go: one step on, one step back, or out of the tour. */
export type TourMove = "next" | "back" | "close";

/** What an app tells the layer of a tour. */
export interface TourOptions {
  /** Called for a key or a press beside the note, with the way it asks for. */
  onMove?: (move: TourMove) => void;
  /** `false`: a press beside the note does nothing, for a note that asks for something. @default true */
  isAdvancingOutside?: boolean;
}

/** Moves the light and the note of one tour. */
export interface TourController {
  /** Lights `target` up and brings the note to it; opens the layer the first time. */
  go(target: Element): void;
  /** Dark layer and note leave. Resolves when they are gone. */
  close(): Promise<void>;
  /** Stops everything at once, for a layer that is taken off the page. */
  destroy(): void;
}
