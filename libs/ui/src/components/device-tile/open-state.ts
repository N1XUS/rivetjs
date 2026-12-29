import { signal, untrack } from "@rivetjs/reactivity";

import type { DeviceTileRootProps } from "./root-props.ts";

/** Whether the details of a tile are seen, held by the app or by us. */
export interface OpenState {
  /** Whether the details are seen now. Tracked. */
  isOpen(): boolean;
  /** Opens or closes the tile, and tells the app. */
  setOpen(next: boolean): void;
}

/** A tile without details, or without a group around it, stays closed. */
export function createOpenState(
  props: Pick<DeviceTileRootProps, "isOpen" | "defaultOpen" | "onOpenChange">,
  canOpen: boolean,
): OpenState {
  const ownOpen = signal(untrack(() => props.defaultOpen) ?? false);
  const state: OpenState = {
    isOpen: () => canOpen && (props.isOpen ?? ownOpen()),
    setOpen(next) {
      if (!canOpen || untrack(state.isOpen) === next) return;
      if (props.isOpen === undefined) ownOpen.set(next);
      props.onOpenChange?.(next);
    },
  };
  return state;
}
