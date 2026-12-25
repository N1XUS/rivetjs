// `@rivetjs/cdk/candle-chart`: prices as candles on a canvas. Neighbours join into longer intervals and come apart again; it is thrown,
// pinched and read. Behaviour and drawing; `@rivetjs/ui/candle-chart` adds the words and the look.
export { attachCandleChart, type CandleChartController, type CandleChartOptions } from "./attach.ts";
export { EDGE, groupCandles, phaseOf, priceRange, priceStep, SLOT, STILL, stillCandles, timeStep, type Candle, type StillCandles } from "./data.ts";
