import { countInRange, endsOf, priceShelf } from "@rivetjs/cdk/price-range";
import type { PriceRangeValue, PriceScale, PriceShelf } from "@rivetjs/cdk/price-range";
import { computed, signal, untrack } from "@rivetjs/reactivity";

import { readGiven, storeGiven } from "../../utils/given.ts";
import type { Given } from "../../utils/given.ts";

/** The longest graph has so many steps, when the app does not say what a step is. */
const MOST_STEPS = 40;

/** The props that say which products there are and which of them are in the range. */
export interface RangeProps {
  /** The price of every product in the smallest unit (`1800` for €18), in any order. */
  values?: readonly number[];
  /** Instead of `values`: how many products there are in each part of the scale, all parts equally wide. For shops with thousands of products. */
  counts?: readonly number[];
  /** Left end of the scale, in the smallest unit. @default 0 */
  min?: number;
  /** Right end of the scale. What costs more stands in the last column. */
  max: number;
  /** A dragged price rests on these. A typed one holds as it is. @default the smallest round amount that makes 40 steps or fewer */
  step?: number;
  /** `[from, to]` in the smallest unit, `null` for no limit; an accessor or a two-way Signal. */
  value?: Given<PriceRangeValue>;
  /** The range to start with when the component holds it. @default [null, null] */
  defaultValue?: PriceRangeValue;
  /** How many products there are, when your app knows better than the prices: other filters, an answer of the server. */
  count?: number;
}

/** The range and its products, for the root and its parts. */
export interface RangeState {
  /** The range the app or the component holds. */
  value: () => PriceRangeValue;
  /** The ends of the scale and its steps. */
  scale: () => PriceScale;
  /** The products in columns, worked out again only when they change. */
  shelf: () => PriceShelf;
  /** How many products there are in the range. */
  count: () => number;
  /** Stores a new range here or in the Signal of the app. */
  set: (value: PriceRangeValue) => void;
}

/** Creates the range, held by the app when it passes one and by the component otherwise. */
export function createRangeState(props: RangeProps): RangeState {
  const ownValue = signal<PriceRangeValue>(untrack(() => props.defaultValue ?? [null, null]));
  const state: RangeState = {
    value: () => readGiven(props.value) ?? ownValue(),
    scale() {
      const min = props.min ?? 0;
      return { min, max: props.max, step: props.step ?? usualStep(props.max - min) };
    },
    shelf: computed(() => priceShelf({ values: props.values, counts: props.counts, ...state.scale() })),
    count: () => props.count ?? countInRange(state.shelf(), state.value()),
    set: (next) => storeGiven(props.value, ownValue, next),
  };
  return state;
}

/** Finds the smallest step that needs 40 steps or fewer: 1, 2 or 5 with zeros. */
function usualStep(span: number): number {
  const least = Math.max(1, span / MOST_STEPS);
  const ten = 10 ** Math.floor(Math.log10(least));
  return ten * ([1, 2, 5, 10].find((part) => part * ten >= least - 1e-9) ?? 10);
}

/** What the page is drawn with, before anybody has touched it. */
export interface FirstRange {
  /** The range as the app gave it. */
  value: PriceRangeValue;
  /** Where the handles stand, each as a share of the scale. */
  places: Record<"--price-from" | "--price-to", string>;
  /** Whether both handles stand at the ends of the scale. */
  isFull: boolean;
  /** Whether there is no product in the range. */
  isEmpty: boolean;
}

/** Reads the range once, for the markup that the behaviour writes from then on. */
export function readFirst(state: RangeState): FirstRange {
  const value = state.value();
  const scale = state.scale();
  const { max, min } = scale;
  const [from, to] = endsOf(value, scale);
  /** Writes where a price stands with five decimals or fewer. */
  const share = (price: number): string => String(+((price - min) / (max - min)).toFixed(5));
  return {
    value,
    places: { "--price-from": share(from), "--price-to": share(to) },
    isFull: from <= min && to >= max,
    isEmpty: !state.count(),
  };
}
