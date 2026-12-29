import type { Gesture } from "../gestures/index.tsx";
import type { EnergyFlows } from "./flows.ts";
import type { EnergyMoment, EnergyPlace } from "./moments.ts";

/** What is said about a moment. */
export interface EnergyWords {
  /** The moment itself: "3:10 PM". */
  time: string;
  /** What happens, in a sentence. */
  text: string;
  /** The number at each place. */
  values: Partial<Record<EnergyPlace, string>>;
  /** How full the battery is. */
  store?: string;
  /** The places nothing goes through now. */
  idle: ReadonlySet<EnergyPlace>;
}

/** What is seen, for content of your own. */
export interface EnergyFlowView {
  /** The moment, in milliseconds since 1970. */
  at: number;
  /** Whether that is now, and not a moment somebody looks at. */
  isNow: boolean;
  /** The numbers of the moment, in kilowatts. */
  moment: EnergyMoment;
  /** How much power takes each way, in kilowatts. */
  flows: EnergyFlows;
  /** What is said about it. */
  words: EnergyWords;
}

/** What an app passes to `attachEnergyFlow`. All of it is read again at `refresh`. */
export interface EnergyFlowOptions {
  /** The day in the order of time, measured and expected. */
  readonly moments: readonly EnergyMoment[];
  /** Start of the day shown, in milliseconds since 1970. */
  readonly from: number;
  /** End of the day shown, in milliseconds since 1970. */
  readonly to: number;
  /** The moment that is now, in milliseconds since 1970. */
  readonly now: number;
  /** The moment the page shows at the beginning. @default now */
  readonly at?: number | null | undefined;
  /** Whether the home has no grid. */
  readonly isOffGrid?: boolean;
  /** What to say about a moment. */
  words: (moment: EnergyMoment, flows: EnergyFlows, at: number) => EnergyWords;
  /** Somebody looks at another moment; `null` when it is now again. */
  onScrub?: (at: number | null) => void;
  /** Called with every picture, for content of your own. */
  onView?: (view: EnergyFlowView) => void;
}

/** Drives an attached picture, and lets go of it. */
export interface EnergyFlowController extends Gesture {
  /** Takes the `input` event of the range input: a key moved it. */
  input(): void;
  /** Runs through all the time between, back to now. The focus goes along: the button for it goes away. */
  goNow(): void;
  /** Runs to a moment, `null` is now. Nothing happens when that is where it goes already, or what `onScrub` has just said. */
  look(at: number | null): void;
  /** Reads everything again after the data, the time or the words changed. */
  refresh(): void;
}
