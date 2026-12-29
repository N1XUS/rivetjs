import {
  controllable,
  controlledValue,
  setControlledValue,
  type ControlledState,
} from "@rivetjs/cdk/interactions";
import type { SheetPlacement, SheetSnapPoint } from "@rivetjs/cdk/sheet-motion";
import { closeOverlay, type OverlayTriggerState } from "@rivetjs/cdk/state/overlays";
import { untrack, type Signal } from "@rivetjs/reactivity";

export type { SheetPlacement, SheetSnapPoint };

/** What an app can say about a sheet on its root: side, snap points, what a drag may do. */
export interface SheetOptions {
  /** The edge the sheet slides in from. @default "bottom" */
  placement?: SheetPlacement;
  /** Close on a drag, a press outside or Escape. @default true */
  isDismissable?: boolean;
  /** Floating sheet: inset from the viewport edges, fully rounded. @default false */
  isDetached?: boolean;
  /** Blocks interaction outside (backdrop, focus trap, scroll lock). `false`: the page stays usable. @default true */
  isModal?: boolean;
  /** Drags start on `Sheet.Handle` only. @default false */
  isHandleOnly?: boolean;
  /** Snap points, smallest first: fractions (0…1) of the viewport, or CSS lengths (`"148px"`, `"20rem"`). */
  snapPoints?: SheetSnapPoint[];
  /** The active snap point (controlled): a value, a two-way Signal, or an accessor. */
  activeSnapPoint?: SheetSnapPoint | null | Signal<SheetSnapPoint | null> | (() => SheetSnapPoint | null);
  /** The snap point a sheet opens at, when the app does not control it. @default the first snap point */
  defaultActiveSnapPoint?: SheetSnapPoint | null;
  /** Called when a drag / handle press / snap changes the active snap point. */
  onActiveSnapPointChange?: (snapPoint: SheetSnapPoint | null) => void;
  /** With snap points: the backdrop is fully opaque from this index (fades in from the previous point). @default the last index */
  fadeFromIndex?: number;
  /** Fraction of the remaining distance a drag must pass to dismiss. @default 0.25 */
  closeThreshold?: number;
  /** Scales the `[data-sheet-wrapper]` element back while the sheet is open. @default false */
  shouldScaleBackground?: boolean;
  /** A release moves at most one snap point (never skips points; dismiss only from the first). @default false */
  snapToSequentialPoint?: boolean;
  /** Every drag frame: the pointer event and the dragged fraction (0 = fully shown). */
  onDrag?: (event: PointerEvent, percentageDragged: number) => void;
  /** Pointer released after a drag: whether the sheet stays open. */
  onRelease?: (event: PointerEvent, open: boolean) => void;
  /** The enter (`true`) / exit (`false`) animation finished. */
  onAnimationEnd?: (open: boolean) => void;
  /** Moves focus to the first focusable element inside on open (default: the dialog itself). @default false */
  shouldAutoFocus?: boolean;
}

/** The names of all options, to take them out of the props of the root. */
export const OPTION_KEYS = [
  "placement",
  "isDismissable",
  "isDetached",
  "isModal",
  "isHandleOnly",
  "snapPoints",
  "activeSnapPoint",
  "defaultActiveSnapPoint",
  "onActiveSnapPointChange",
  "fadeFromIndex",
  "closeThreshold",
  "shouldScaleBackground",
  "snapToSequentialPoint",
  "onDrag",
  "onRelease",
  "onAnimationEnd",
  "shouldAutoFocus",
] as const satisfies readonly (keyof SheetOptions)[];

/** Options that always have a value, as we give one when the app gives none. */
type WithDefault =
  | "placement"
  | "isDismissable"
  | "isDetached"
  | "isModal"
  | "isHandleOnly"
  | "shouldScaleBackground"
  | "snapToSequentialPoint"
  | "shouldAutoFocus";

/** Options that stay as the app gave them, or missing. */
type AsGiven = "snapPoints" | "fadeFromIndex" | "closeThreshold" | "onDrag" | "onRelease" | "onAnimationEnd";

/** What the parts of a sheet share: its options, and the snap point it stands at. Only `snap` changes later. */
export interface SheetState
  extends Readonly<Required<Pick<SheetOptions, WithDefault>>>, Readonly<Pick<SheetOptions, AsGiven>> {
  /** The snap point it stands at, `null` without snap points. */
  readonly snap: ControlledState<SheetSnapPoint | null>;
  /** Whether the app controls the snap point. If not, a closed sheet goes back to `defaultSnap`. */
  readonly isSnapControlled: boolean;
  /** The snap point a sheet opens at when the app does not control it. */
  readonly defaultSnap: SheetSnapPoint | null;
  /** Written on the dialog as `data-sheet-id`, by which nested sheets find it. */
  readonly sheetId: string;
  /** The id of the sheet around this one, for a nested sheet. */
  readonly parentId: string | undefined;
}

/** Makes the state of a sheet from its options. They are read once. */
export function createSheetState(
  options: SheetOptions,
  sheetId: string,
  parentId: string | undefined,
): SheetState {
  const snapPoints = options.snapPoints?.length ? options.snapPoints : undefined;
  const firstPoint = snapPoints?.[0] ?? null;
  const defaultSnap =
    options.defaultActiveSnapPoint === undefined ? firstPoint : options.defaultActiveSnapPoint;
  return {
    placement: options.placement ?? "bottom",
    isDismissable: options.isDismissable ?? true,
    isDetached: !!options.isDetached,
    isModal: options.isModal ?? true,
    isHandleOnly: !!options.isHandleOnly,
    snapPoints,
    snap: controllable<SheetSnapPoint | null>(
      options.activeSnapPoint,
      defaultSnap,
      options.onActiveSnapPointChange,
    ),
    isSnapControlled: options.activeSnapPoint !== undefined,
    defaultSnap,
    fadeFromIndex: options.fadeFromIndex,
    closeThreshold: options.closeThreshold,
    shouldScaleBackground: !!options.shouldScaleBackground,
    snapToSequentialPoint: !!options.snapToSequentialPoint,
    shouldAutoFocus: !!options.shouldAutoFocus,
    sheetId,
    parentId,
    onDrag: options.onDrag,
    onRelease: options.onRelease,
    onAnimationEnd: options.onAnimationEnd,
  };
}

/** The number of the active snap point: `-1` without snap points, 0 for a value that is none of them. */
export function sheetSnapIndex(state: SheetState, value: SheetSnapPoint | null = state.snap.value()): number {
  const points = state.snapPoints;
  if (!points) return -1;
  return Math.max(0, points.indexOf(value as SheetSnapPoint));
}

/** The number of the snap point a sheet is drawn at first, 0 without snap points. Later changes do not redraw it. */
export const firstSnapIndex = (state: SheetState): number =>
  Math.max(
    0,
    untrack(() => sheetSnapIndex(state)),
  );

/** Makes the snap point with this number the active one. The sheet follows it. */
export function setSheetSnapIndex(state: SheetState, index: number): void {
  const points = state.snapPoints;
  if (!points) return;
  untrack(() => setControlledValue(state.snap, points[Math.max(0, Math.min(points.length - 1, index))]!));
}

/** What a press on the handle does: one snap point further. After the last one the sheet closes, or starts over if it may not close. */
export function cycleSheetSnap(state: SheetState, overlay: OverlayTriggerState | null | undefined): void {
  const points = state.snapPoints;
  if (!points) return;
  const index = untrack(() => sheetSnapIndex(state, controlledValue(state.snap)));
  if (index < points.length - 1) return setSheetSnapIndex(state, index + 1);
  if (state.isDismissable && overlay) return closeOverlay(overlay);
  setSheetSnapIndex(state, 0);
}

/** Goes back to the first snap point after the sheet closed, unless the app controls it. */
export function resetSheetSnap(state: SheetState): void {
  if (state.isSnapControlled || !state.snapPoints) return;
  untrack(() => setControlledValue(state.snap, state.defaultSnap));
}
