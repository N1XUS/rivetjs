// The parts that `HoldMenu` and `HoldFan` share. `../hold-fan` imports them from here.
export { holdOf } from "./context.ts";
export type { HoldState } from "./context.ts";
export { holdButton } from "./hold-button.tsx";
export type { HoldButtonProps } from "./hold-button.tsx";
export { HoldItem } from "./hold-item.tsx";
export type { HoldItemProps } from "./hold-item.tsx";
export { holdActions } from "./hold-layer.tsx";
export type { HoldActionsProps } from "./hold-layer.tsx";
export { Hold } from "./hold-root.tsx";
export type { HoldRootProps } from "./hold-root.tsx";
export { holdArea, holdTrigger } from "./hold-trigger.tsx";
export type { HoldAreaProps, HoldTriggerProps } from "./hold-trigger.tsx";
