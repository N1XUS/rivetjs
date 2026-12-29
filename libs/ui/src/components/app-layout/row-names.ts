import type { TooltipContentProps } from "../tooltip/tooltip.tsx";
import type { NamesView } from "./row-names-view.tsx";

/** What an app can choose for the tooltips beside the icons: every prop of `Tooltip.Content` but those the menu fills in itself. */
export type RowNameProps = Omit<TooltipContentProps, "children" | "triggerRef" | "isOpen" | "defaultOpen">;

/** A name that should be read, with the item it belongs to. */
interface WantedName {
  /** The item whose icon stands alone. */
  item: HTMLElement;
  /** The word that has no room beside it. */
  name: string;
}

/** Shows the names of rows beside their icons while the menu has no room for words. */
export interface RowNames {
  /** Shows the name of an item, or lets the last one go. */
  show: (item: HTMLElement | undefined, name: string) => void;
  /** Takes the tooltips off the page. */
  destroy: () => void;
}

/** Creates the tooltips of a menu. Their code is fetched with the first name, so a page that never folds its menu does not pay for it. */
export function createRowNames(root: HTMLElement, props: () => RowNameProps | false | undefined): RowNames {
  let view: NamesView | undefined;
  let loading: Promise<void> | undefined;
  let isGone = false;
  /** The name that was asked for last, which is the one to show when the code is there. */
  let last: WantedName | undefined;

  /** Fetches the tooltips and shows what is wanted by then. */
  async function load(): Promise<void> {
    const { mountNames } = await import("./row-names-view.tsx");
    if (isGone) return;
    view = mountNames(root, props() || {});
    if (last) view.show(last.item, last.name);
  }

  return {
    /** Remembers the wish, and answers it at once when the code is there. */
    show(item, name) {
      if (props() === false) return;
      last = item && { item, name };
      if (view) view.show(item, name);
      else if (item) loading ??= load().catch(() => void (loading = undefined));
    },
    /** Ends every tooltip with the layout. */
    destroy() {
      isGone = true;
      view?.destroy();
    },
  };
}
