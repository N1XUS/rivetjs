// `@rivetjs/cdk/hold-menu`: hold an element and pick an action without letting go: from a menu under the lifted element, or from a
// fan around the finger. Behaviour only; `@rivetjs/ui/hold-menu` and `@rivetjs/ui/hold-fan` add the look.
export { attachHoldFan, fanSpots } from "./fan.ts";
export { attachHoldMenu } from "./menu.ts";
export type { HoldController, HoldMenuOptions, HoldPoint } from "./layer.ts";
