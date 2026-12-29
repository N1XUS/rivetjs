import { deliveryView, optionColumns, resolveDelivery } from "@rivetjs/cdk/delivery-picker";
import type {
  DeliveryDayPart,
  DeliveryPlan,
  DeliveryValue,
  DeliveryView,
  DeliveryWay,
} from "@rivetjs/cdk/delivery-picker";
import { signal, untrack } from "@rivetjs/reactivity";

import { readGiven, writeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";
import type { DeliveryPickerLabels } from "./labels.ts";

/** The props that say what a shop delivers, when it is free, and what is chosen. */
export interface PlanProps {
  /** To the door, to a shop, to a locker: each with its days, their prices, and its times or places. */
  ways: readonly DeliveryWay[];
  /** What is chosen, an accessor or a two-way Signal. */
  value?: Given<DeliveryValue>;
  /** What is left out, or cannot be had any more, is replaced by the first that can. @default the first open day of the first way */
  defaultValue?: Partial<DeliveryValue>;
  /** From this amount on the days cost nothing. */
  goal?: number;
  /** What counts towards the goal: the products in the bag. */
  spent?: number;
  /** Says that the days cost nothing, whatever the goal says. */
  isFree?: boolean;
  /** ISO 4217 code of the prices. @default "USD" */
  currency?: string;
  /** Language of dates and prices. @default the nearest I18nProvider */
  locale?: string;
  /** Another way to write a day, `undefined` for ours: "Today". `"long"` stands in the summary and in the name of the day. */
  formatDay?: (date: string, part: DeliveryDayPart) => string | undefined;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<DeliveryPickerLabels>;
}

/** What the view is made from. */
interface ViewSources {
  /** The live props of the root. */
  props: PlanProps;
  /** The language around the component, for an app that names none. */
  nearestLocale: string;
  /** The words of the app, or ours. */
  words: DeliveryPickerLabels;
}

/** The choice and what the page shows of it. */
export interface ViewState {
  /** What is chosen, by the app or here. It may be out of date: `view` has what counts. */
  value: () => DeliveryValue | null;
  /** Code of the money, ours when the app names none. */
  currency: () => string;
  /** Language of dates and prices, the nearest one when the app names none. */
  locale: () => string;
  /** The plan of the shop, with our defaults. */
  plan: () => DeliveryPlan;
  /** Everything the page shows, made again only when something in it is new. */
  view: () => DeliveryView;
  /** Stores a new choice here and in the Signal of the app. */
  set: (value: DeliveryValue) => void;
}

/**
 * Creates the choice and its view. The view is kept by hand and not in a `computed`: a component that makes 8 signals, those of its
 * children counted, is adopted later than the press that changes its props (`DEFER_WEIGHT` in the runtime), and then there is nothing
 * left to move.
 */
export function createViewState({ props, nearestLocale, words }: ViewSources): ViewState {
  const own = signal<DeliveryValue | null>(untrack(() => resolveDelivery(props.ways, props.defaultValue)));
  let lastInput: unknown[] = [];
  let lastView: DeliveryView | undefined;

  const state: ViewState = {
    value: () => (props.value === undefined ? own() : readGiven(props.value)),
    currency: () => props.currency ?? "USD",
    locale: () => props.locale ?? nearestLocale,
    plan: () => ({
      ways: props.ways,
      isFree: props.isFree,
      goal: props.goal,
      spent: props.spent,
      currency: state.currency(),
      locale: state.locale(),
      formatDay: props.formatDay,
    }),
    view() {
      const plan = state.plan();
      const value = state.value();
      const input = [...Object.values(plan), value, props.labels];
      if (!lastView || input.some((part, i) => part !== lastInput[i])) {
        lastInput = input;
        lastView = deliveryView(plan, resolveDelivery(plan.ways, value), words);
      }
      return lastView;
    },
    set(value) {
      own.set(value);
      untrack(() => writeGiven(props.value, value));
    },
  };
  return state;
}

/** What the server writes on the root for the choice. From the first touch on, the picker writes it. */
interface FirstPlaces {
  /** Whether any day is chosen. */
  hasDay: boolean;
  /** Whether any time or place is chosen. */
  hasOption: boolean;
  /** Where the circle and the ring stand, as CSS variables. */
  style: Record<string, string>;
}

/** Works out where the chosen day and option stand in the first picture. */
export function firstPlaces({ days, options }: DeliveryView): FirstPlaces {
  const day = days.findIndex((each) => each.isChosen);
  const option = options.findIndex((each) => each?.isChosen);
  const columns = optionColumns(options.length);
  return {
    hasDay: day >= 0,
    hasOption: option >= 0,
    style: {
      "--delivery-day": String(Math.max(0, day)),
      "--delivery-option-column": String(Math.max(0, option) % columns),
      "--delivery-option-row": String(Math.floor(Math.max(0, option) / columns)),
    },
  };
}
