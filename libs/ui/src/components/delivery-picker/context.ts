import type {
  DeliveryDayView,
  DeliveryOptionView,
  DeliveryPickerController,
  DeliveryValue,
  DeliveryView,
  DeliveryWay,
} from "@rivetjs/cdk/delivery-picker";
import { createContext, useContext } from "@rivetjs/reactivity";

import type { DeliveryPickerLabels } from "./labels.ts";

/** What `useDeliveryPicker()` gives a component of yours inside, and `DeliveryPicker.Summary` its function child. */
export interface DeliveryPickerState {
  /** What is chosen, `null` when nothing can be delivered. */
  value: () => DeliveryValue | null;
  /** What the delivery costs with everything on top, in the smallest unit. */
  price: () => number;
  /** The same as text: `€4.90`, or the word for free. */
  cost: () => string;
  /** The choice in one line, as `labels.summary` writes it. */
  summary: () => string;
  /** All days, with the prices of the chosen way. */
  days: () => readonly DeliveryDayView[];
  /** The times or places of the chosen way. */
  options: () => readonly DeliveryOptionView[];
  /** Tells whether the days cost nothing right now. */
  isFree: () => boolean;
  /** Goes to another way by its `id`, on the same day when it can be had. */
  chooseWay: (id: string) => void;
  /** Chooses a day. Does nothing on a day without a delivery. */
  chooseDay: (date: string) => void;
  /** Chooses a time or a place by its `id`, unless it is taken. */
  chooseOption: (id: string) => void;
}

/** What the root shares with its parts, more than an app gets. */
export interface DeliveryPickerContextValue {
  /** What an app gets, too. */
  picker: DeliveryPickerState;
  /** The behaviour, attached when somebody asks for it first. */
  controller: () => DeliveryPickerController | undefined;
  /** Called when the days are drawn, for the first time or again. */
  reconnect: () => void;
  /** The words of the app, or ours. */
  words: DeliveryPickerLabels;
  /** All ways of delivery, as the app gave them. */
  ways: () => readonly DeliveryWay[];
  /** Everything the page shows of the plan and the choice. */
  view: () => DeliveryView;
  /** Days whose number the app has left out: there is none in the circle over them. Known once they are drawn. */
  isPlain: Map<string, boolean>;
  /**
   * Gives "" at all times, but is read by every day and option, and changes before the picker writes into them: a row of a resumed page
   * adopted later would put its first column back.
   */
  wake: () => string;
  /** Start of the names of the radio buttons. */
  id: string;
  /** Whether people are kept from choosing. */
  isDisabled: () => boolean | undefined;
}

export const DeliveryPickerContext = createContext<DeliveryPickerContextValue | null>(null);
export const DayContext = createContext<(() => DeliveryDayView) | null>(null);
export const OptionContext = createContext<(() => DeliveryOptionView) | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useDelivery = (part: string): DeliveryPickerContextValue => {
  const context = useContext(DeliveryPickerContext);
  if (!context) throw new Error(`${part} outside DeliveryPicker`);
  return context;
};

/** Gives a part the day it stands in, and names the part when there is none. */
export const useDay = (part: string): (() => DeliveryDayView) => {
  const day = useContext(DayContext);
  if (!day) throw new Error(`${part} outside DeliveryPicker.Day`);
  return day;
};

/** Gives a part the option it stands in, and names the part when there is none. */
export const useOption = (part: string): (() => DeliveryOptionView) => {
  const option = useContext(OptionContext);
  if (!option) throw new Error(`${part} outside DeliveryPicker.Option`);
  return option;
};

/** What is chosen, what it costs, and the ways to choose, for a component of yours inside. */
export const useDeliveryPicker = (): DeliveryPickerState => useDelivery("useDeliveryPicker").picker;
