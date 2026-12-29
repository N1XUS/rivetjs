// What a popover hands to the motion of its panel, and what it gets back. Types only: a popover without motion loads none of it.
import type { PlacementAxis } from "../overlay/position.ts";

/** A rectangle in the window. */
export interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

export interface PanelSource {
  /** What the panel belongs to, where it is now: a button, a field, a point. `null` when it is gone. */
  anchor(): Box | null;
  /** The element the panel opens from. Parts marked with `data-shared` in it travel into the panel. */
  trigger(): Element | null | undefined;
  /** The side of the anchor the panel is on, after flipping. */
  placement(): PlacementAxis | null;
  arrow?(): Element | null | undefined;
  /** The panel was made just now, not drawn by the server. */
  isNew?(): boolean;
}

export interface PanelMotionController {
  /** Opens, or turns round on the way. Resolves when the panel is there, or when something else took over. */
  open(): Promise<void>;
  /** Closes. Resolves when nothing is seen any more; never when it is opened again on the way. */
  close(): Promise<void>;
  /** The panel may have another place, side or size. */
  update(): void;
  destroy(): void;
}

/** `attachPanelMotion`, `attachTooltipMotion`: the `motion` of a cdk `Popover` / `Tooltip`. */
export type PanelMotion = (panel: HTMLElement, source: PanelSource) => PanelMotionController;

export interface DrillInPlace {
  /** What the submenu hangs from: the row, at the top of the panel. */
  targetRect(): DOMRect;
  /** How high it may get. */
  maxHeight(): number;
  motion: PanelMotion;
}

/**
 * `drillIn`: the `drillIn` of a cdk `SubmenuTrigger`. Called whenever its submenu opens; `null` when it opens beside its parent. `isRootOpen`
 * tells whether only this level closes or the whole menu.
 */
export type DrillIn = (row: HTMLElement, isRootOpen: () => boolean) => DrillInPlace | null;
