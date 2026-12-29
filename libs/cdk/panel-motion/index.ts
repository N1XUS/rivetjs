// @rivetjs/cdk/panel-motion: the motion of things that open from a button.
// - `attachPanelMotion`: a panel is its button, opened. For the `motion` prop of `Popover`.
// - `drillIn`: a submenu in the panel of its parent. For the `drillIn` prop of `SubmenuTrigger`.
// - `attachTooltipMotion`: tooltips, one of them for a group. For the `motion` prop of `Tooltip`.
// - `attachGlide`: one tooltip for many small things, from one to the next.
// Each stands alone: what is not imported costs nothing, and the parts have no motion of their own.
export { attachPanelMotion } from "./panel.ts";
export { drillIn } from "./drill-in.ts";
export { attachTooltipMotion } from "./tooltip.ts";
export { attachGlide, type Glide } from "./glide.ts";
export type { Box, DrillIn, DrillInPlace, PanelMotion, PanelMotionController, PanelSource } from "./types.ts";
