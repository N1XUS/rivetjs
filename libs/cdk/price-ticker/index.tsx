// `@rivetjs/cdk/price-ticker`: a list of live prices. Only digits that changed move, rows overtake each other, and nothing is written
// that nobody can see. Behaviour only; `@rivetjs/ui/price-ticker` adds the look.
export { attachPriceTicker, moveOf, sortPrices, type PriceTickerController, type PriceTickerOptions, type TickerPrice, type TickerSort } from "./attach.ts";
export { LINE, priceLine } from "./line.ts";
