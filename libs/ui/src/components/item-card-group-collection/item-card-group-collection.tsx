import { GridList as GridListPrimitive } from "@rivetjs/cdk/grid-list";
import type { GridListProps as GridListPrimitiveProps } from "@rivetjs/cdk/grid-list";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ItemCardGroupVariants } from "../../../styles/src/components/item-card-group/index.ts";
import { itemCardGroupVariants } from "../../../styles/src/components/item-card-group/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { ITEM_CARD_ROW, ItemCardCollectionContext } from "../item-card/item-card-collection.ts";
import type { ItemCardCollectionContextValue } from "../item-card/item-card-collection.ts";
import { ItemCardRow } from "../item-card/item-card-row.tsx";

const IN_COLLECTION: ItemCardCollectionContextValue = { inCollection: true };

/** Props of the group whose cards can be focused, selected and opened. */
interface ItemCardGroupCollectionProps<T extends object = object>
  extends Omit<GridListPrimitiveProps<T>, "layout" | "class" | "style">, ItemCardGroupVariants {
  /** How many cards stand side by side with `layout="grid"`. On a phone it is always one. @default 2 */
  columns?: 2 | 3 | 4;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * An `ItemCardGroup` whose cards are rows of one list: arrow keys move between them, typing finds one, and a
 * press selects or opens it. Name it with `aria-label`.
 */
function ItemCardGroupCollection<T extends object>(props: ItemCardGroupCollectionProps<T>): JSX.Element {
  ITEM_CARD_ROW.Row = ItemCardRow;
  const [local, rest] = splitLive(props, ["class", "layout", "variant", "columns"]);
  const layout = local.layout ?? "list";
  const cls = itemCardGroupVariants({ layout, variant: local.variant }).base({ class: local.class });
  const columns = local.columns;
  return (
    <Provider token={ItemCardCollectionContext} value={IN_COLLECTION}>
      {() => (
        <GridListPrimitive
          data-slot="item-card-group"
          data-layout={layout}
          {...(rest as GridListPrimitiveProps<T>)}
          layout={layout === "grid" ? "grid" : "stack"}
          class={cls}
          style={columns === undefined ? undefined : { "--item-card-group-columns": String(columns) }}
        />
      )}
    </Provider>
  );
}

export { ItemCardGroupCollection };
export type { ItemCardGroupCollectionProps };
