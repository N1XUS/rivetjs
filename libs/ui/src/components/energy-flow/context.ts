import type {
  EnergyDay,
  EnergyFlows,
  EnergyFlowView,
  EnergyLayout,
  EnergyMoment,
  EnergyPlace,
} from "@rivetjs/cdk/energy-flow";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { EnergyBehavior } from "./behavior.ts";
import type { EnergyLabel } from "./labels.ts";
import type { DayRange, HourMark } from "./range.ts";

/** What is seen now, and what can be done. It changes with every picture while the time runs. */
export interface EnergyFlowState {
  /** The moment, in milliseconds since 1970. */
  at: () => number;
  /** Whether that is now, and not a moment somebody looks at. */
  isNow: () => boolean;
  /** The numbers of the moment, in kilowatts. */
  moment: () => EnergyMoment;
  /** Power from each place to each other one. */
  flows: () => EnergyFlows;
  /** The moment in words: "3:10 PM". */
  time: () => string;
  /** The sentence for the moment. */
  text: () => string;
  /** Runs back to now, through all the time between. */
  goNow: () => void;
  /** Runs to a moment, `null` is now. */
  look: (at: number | null) => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface EnergyFlowContextValue {
  /** What is seen and what can be done, open to apps. */
  flow: EnergyFlowState;
  /** What is seen now, with its words. */
  view: () => EnergyFlowView;
  /** One of our words, or the one of the app. */
  label: EnergyLabel;
  /** The box of the picture, and where its places are. */
  layout: () => EnergyLayout;
  /** Kilowatts at a place, at the moment that is seen. */
  amountOf: (place: EnergyPlace) => number;
  /** The day shown: start, now, end. */
  range: () => DayRange;
  /** The curves of the day. */
  day: () => EnergyDay;
  /** The hours under the day. */
  hours: () => readonly HourMark[];
  /** Width of the longest time, in digits. */
  longest: () => string;
  /** The cdk on the root, attached at the first call. */
  attach: EnergyBehavior["attach"];
}

export const EnergyFlowContext = createContext<EnergyFlowContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useEnergy = (part: string): EnergyFlowContextValue => {
  const context = useContext(EnergyFlowContext);
  if (!context) throw new Error(`${part} outside EnergyFlow`);
  return context;
};

/** The moment that is seen and how to change it, for a component of yours inside. */
export const useEnergyFlow = (): EnergyFlowState => useEnergy("useEnergyFlow").flow;
