// `@rivetjs/cdk/order-book`: what is for sale and what is wanted around a price, live, and what an order that deep would cost.
// Behaviour and arithmetic; `@rivetjs/ui/order-book` adds the look.
export { attachOrderBook, bookKey, type OrderBookController, type OrderBookOptions } from "./attach.ts";
export { depthOf, orderFor, orderOf, type BookLevel, type BookOrder, type BookSide } from "./book.ts";
