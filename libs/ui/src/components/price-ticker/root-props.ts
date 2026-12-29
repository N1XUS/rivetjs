import type { TickerPrice, TickerSort } from "@rivetjs/cdk/price-ticker";
import type { Signal } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { PartProps } from "../../utils/part-props.ts";
import type { PriceTickerLabels } from "./labels.ts";

/** One item of the list, with its price now and what is said about it. */
export interface PriceTickerItem extends TickerPrice {
  /** Smaller words below the name. */
  description?: string;
  /** Prices from before, oldest first: the small line begins with the last 24 of them. */
  history?: readonly number[];
  /** Makes a link of the row. */
  href?: string;
}

/** What an app passes to `PriceTicker`: items with live prices, and how to write them. */
export interface PriceTickerRootProps extends PartProps<"div"> {
  /** Every item with its price now. Set them as often as prices come: a frame shows the newest ones. */
  items: readonly PriceTickerItem[];
  /** `"move"` begins with what rose most. @default "given" */
  sort?: TickerSort;
  /** Stops all of it. A signal is written too. @default the pause button decides */
  isPaused?: boolean | Signal<boolean> | (() => boolean);
  /** Whether it begins paused, when nobody holds it. @default false */
  defaultPaused?: boolean;
  /** Somebody pressed the pause button, or `setPaused` was called. */
  onPausedChange?: (isPaused: boolean) => void;
  /** Makes a button of every row that has no `href`. */
  onAction?: (id: string) => void;
  /** Milliseconds between two points of the small line. @default 1000 */
  every?: number;
  /** Digits after the decimal sign. @default 2 */
  digits?: number;
  /** ISO 4217 code of the prices. */
  currency?: string;
  /** The language that the numbers are written in. @default the nearest I18nProvider */
  locale?: string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<PriceTickerLabels>;
  /** What stands above the list, beside the pause button. */
  label?: Content;
  /** The parts, in your order, with anything of yours between them. @default Head and List */
  children?: Content;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "children",
  "class",
  "currency",
  "defaultPaused",
  "digits",
  "every",
  "isPaused",
  "items",
  "label",
  "labels",
  "locale",
  "onAction",
  "onPausedChange",
  "ref",
  "sort",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<PriceTickerRootProps, (typeof OWN_PROPS)[number]>;
