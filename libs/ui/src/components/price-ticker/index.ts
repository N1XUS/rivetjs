import { PriceTickerHead, PriceTickerLabel, PriceTickerPauseButton } from "./head.tsx";
import { PriceTickerList } from "./list.tsx";
import { PriceTickerRoot } from "./root.tsx";
import { PriceTickerRow } from "./row.tsx";
import {
  PriceTickerRowChange,
  PriceTickerRowLine,
  PriceTickerRowNumbers,
  PriceTickerRowPrice,
} from "./row-numbers.tsx";
import { PriceTickerRowDescription, PriceTickerRowName, PriceTickerRowWords } from "./row-words.tsx";
import type { PriceTickerHeadProps, PriceTickerLabelProps, PriceTickerPauseButtonProps } from "./head.tsx";
import type { PriceTickerListProps } from "./list.tsx";
import type { PriceTickerRowProps } from "./row.tsx";
import type {
  PriceTickerRowChangeProps,
  PriceTickerRowLineProps,
  PriceTickerRowNumbersProps,
  PriceTickerRowPriceProps,
} from "./row-numbers.tsx";
import type {
  PriceTickerRowDescriptionProps,
  PriceTickerRowNameProps,
  PriceTickerRowWordsProps,
} from "./row-words.tsx";
import type { PriceTickerRootProps } from "./root-props.ts";

/** The whole list, with its parts as members. */
export const PriceTicker = Object.assign(PriceTickerRoot, {
  Root: PriceTickerRoot,
  Head: PriceTickerHead,
  Label: PriceTickerLabel,
  PauseButton: PriceTickerPauseButton,
  List: PriceTickerList,
  Row: PriceTickerRow,
  RowWords: PriceTickerRowWords,
  RowName: PriceTickerRowName,
  RowDescription: PriceTickerRowDescription,
  RowLine: PriceTickerRowLine,
  RowNumbers: PriceTickerRowNumbers,
  RowPrice: PriceTickerRowPrice,
  RowChange: PriceTickerRowChange,
});

/** The props of every part, by its name. */
export type PriceTicker = {
  Props: PriceTickerRootProps;
  RootProps: PriceTickerRootProps;
  HeadProps: PriceTickerHeadProps;
  LabelProps: PriceTickerLabelProps;
  PauseButtonProps: PriceTickerPauseButtonProps;
  ListProps: PriceTickerListProps;
  RowProps: PriceTickerRowProps;
  RowWordsProps: PriceTickerRowWordsProps;
  RowNameProps: PriceTickerRowNameProps;
  RowDescriptionProps: PriceTickerRowDescriptionProps;
  RowLineProps: PriceTickerRowLineProps;
  RowNumbersProps: PriceTickerRowNumbersProps;
  RowPriceProps: PriceTickerRowPriceProps;
  RowChangeProps: PriceTickerRowChangeProps;
};

export { PriceTickerHead, PriceTickerLabel, PriceTickerPauseButton } from "./head.tsx";
export { PriceTickerList } from "./list.tsx";
export { PriceTickerRoot } from "./root.tsx";
export { PriceTickerRow } from "./row.tsx";
export {
  PriceTickerRowChange,
  PriceTickerRowLine,
  PriceTickerRowNumbers,
  PriceTickerRowPrice,
} from "./row-numbers.tsx";
export { PriceTickerRowDescription, PriceTickerRowName, PriceTickerRowWords } from "./row-words.tsx";
export type { PriceTickerHeadProps, PriceTickerLabelProps, PriceTickerPauseButtonProps } from "./head.tsx";
export type { PriceTickerListProps } from "./list.tsx";
export type { PriceTickerRowProps } from "./row.tsx";
export type {
  PriceTickerRowChangeProps,
  PriceTickerRowLineProps,
  PriceTickerRowNumbersProps,
  PriceTickerRowPriceProps,
} from "./row-numbers.tsx";
export type {
  PriceTickerRowDescriptionProps,
  PriceTickerRowNameProps,
  PriceTickerRowWordsProps,
} from "./row-words.tsx";
export type {
  PriceTickerItem,
  PriceTickerRootProps,
  PriceTickerRootProps as PriceTickerProps,
} from "./root-props.ts";
export type { PriceTickerLabels } from "./labels.ts";
export { usePriceTicker } from "./context.ts";
export type { PriceTickerControls, PriceTickerRowState } from "./context.ts";
export { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
export type { PriceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
