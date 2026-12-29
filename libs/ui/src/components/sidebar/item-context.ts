import type { ControlledState } from "@rivetjs/cdk/interactions";
import { setControlledValue } from "@rivetjs/cdk/interactions";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";

import type { AppLayoutContextValue } from "../app-layout/context.ts";
import { isPanelOpen } from "../app-layout/state.ts";

/** What an item shares with its row, its arrow and its pages. */
export interface ItemContextValue {
  /** Whether the pages of the item are shown, with the callback of the app. */
  control: ControlledState<boolean>;
  /** Whether the pages can be folded away at all. */
  isExpandable: boolean;
  /** Whether nobody may fold or unfold it now. */
  isDisabled: () => boolean;
  /** Whether it stands in no other item: only then its pages can open beside the menu. */
  isOutermost: boolean;
}

/** Carries an item to its parts, `null` outside of one. */
export const ItemContext = createContext<ItemContextValue | null>(null);

/** Reads the item around a part, and names the part when there is none. */
export function useItem(part: string): ItemContextValue {
  const item = useContext(ItemContext);
  if (!item) throw new Error(`${part} outside Sidebar.MenuItem`);
  return item;
}

/** Says for screen readers whether the pages of an item can be seen. Below links on top nothing is open until the moving side opens it. */
export function expandedWord(item: ItemContextValue, layout: AppLayoutContextValue): "true" | "false" {
  const isShut = item.isOutermost && layout.isOnTop() && !layout.isPhone();
  return !isShut && item.control.value() ? "true" : "false";
}

/** Tells whether the pages of an item open beside it instead of below: the menu is icons, or stands on top. */
function opensBeside(layout: AppLayoutContextValue): boolean {
  const { menu } = layout.state;
  if (untrack(menu.isOver)) return false;
  const { links, collapsible } = layout.root()?.dataset ?? {};
  return links === "top" || (collapsible === "icon" && !untrack(() => isPanelOpen(menu)));
}

/** Set while a press is made again, so that it is never made a third time. */
let isRepeated = false;

/** Makes a press again that came before the moving side. */
function pressAgain(row: HTMLElement): void {
  if (!row.isConnected) return;
  isRepeated = true;
  row.click();
  isRepeated = false;
}

/**
 * Folds or unfolds the pages of an item. In a menu of icons they open beside it, which is the work of the moving side: a press that came
 * before it is made again once it is there.
 */
export function toggleItem(item: ItemContextValue, layout: AppLayoutContextValue, row: HTMLElement): void {
  if (item.isDisabled() || isRepeated) return;
  if (item.isOutermost && opensBeside(layout)) return void layout.wake().then(() => pressAgain(row));
  layout.whenReady(() => setControlledValue(item.control, (isOpen) => !isOpen));
}
