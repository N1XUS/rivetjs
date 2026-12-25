// `@rivetjs/cdk/selection-mark`: the mark of the chosen item on its way to another one. `attachGroupMotion` is the `motion` of a
// `ToggleButtonGroup` with a SelectionIndicator, `attachToggleMotion` of one whose buttons paint themselves; `selectionMark` and
// `selectionPatches` are for lists of your own, `pageSlide` for a row of page numbers. No styles, nothing at import.
export { attachGroupMotion, attachToggleMotion, type GroupMotionOptions, type ToggleMotionOptions } from "./group.ts";
export type { AttachGroupMotion, GroupMotion, MovingGroup } from "./types.ts";
export { selectionMark, type Axis, type SelectionMark, type SelectionMarkOptions } from "./mark.ts";
export { pageSlide, type PageSlide, type PageSlideOptions } from "./pages.ts";
export { selectionPatches, type SelectionPatches, type SelectionPatchesOptions } from "./patches.ts";
export { attachPull, type PullOptions } from "./pull.ts";
