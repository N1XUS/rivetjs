// `@rivetjs/cdk/price-range`: a price range on a graph of the products. Behaviour only; `@rivetjs/ui/price-range` adds the look.
export { attachPriceRange, handlePlaces, priceFieldDigits, priceFieldText, type PriceRangeController, type PriceRangeOptions } from "./attach.ts";
export { dotPaths, formOf, graphPaths, MOST_DOTS, piecePaths, PRICE_FORMS, USUAL_SIZE, type GraphPaths, type GraphSize, type PriceForm } from "./graph.ts";
export {
  countInRange,
  endsOf,
  litIn,
  nearestRange,
  priceShelf,
  reachOf,
  restOf,
  stepFrom,
  valueOf,
  type PriceRangeValue,
  type PriceScale,
  type PriceShelf,
  type PriceSource,
} from "./shelf.ts";
