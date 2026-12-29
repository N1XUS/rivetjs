import { GridListItem as GridListItemPrimitive } from "@rivetjs/cdk/grid-list";
import type {
  GridListItemProps as GridListItemPrimitiveProps,
  GridListItemRenderProps,
} from "@rivetjs/cdk/grid-list";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ItemCardVariants } from "../../../styles/src/components/item-card/index.ts";
import { itemCardVariants } from "../../../styles/src/components/item-card/index.ts";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ItemCardCollectionContext } from "./item-card-collection.ts";
import type { ItemCardCollectionContextValue } from "./item-card-collection.ts";

/** Given to what stands in the row: a card inside of a card is a plain one again. */
const NO_COLLECTION: ItemCardCollectionContextValue = {};

/** Props of a card in a group that people walk through with the keyboard, those of a cdk `GridListItem`. */
interface ItemCardRowProps<T extends object = object>
  extends Omit<GridListItemPrimitiveProps<T>, "class" | "children" | "render" | "style">, ItemCardVariants {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Styles for the row, or a function that gets its state. */
  style?: GridListItemPrimitiveProps<T>["style"];
  /** Marks the card that is open or playing now, also for screen readers. */
  isCurrent?: boolean | (() => boolean);
  /** The parts of the card, in your order. */
  children?: Content;
}

/** The card as one row of a list with keyboard, selection and an action. The group chooses this form. */
function ItemCardRow<T extends object>(props: ItemCardRowProps<T>): JSX.Element {
  const [local, rest] = splitLive(props, ["class", "variant", "isCurrent", "children"]);
  const isCurrent = accessorIfLive(local, "isCurrent");
  const fixedMark = isCurrent ? "true" : undefined;
  // Made here and not outside, because a page from the server keeps it.
  /** The mark of the open card, as a function when it can change. */
  const current =
    typeof isCurrent === "function"
      ? () => {
          const v: unknown = isCurrent();
          return (typeof v === "function" ? v() : v) ? "true" : undefined;
        }
      : fixedMark;
  const cls = itemCardVariants({ variant: local.variant }).base({ class: local.class });
  const children = local.children;
  return (
    <GridListItemPrimitive
      data-slot="item-card"
      data-current={current as never}
      {...(rest as GridListItemPrimitiveProps<T>)}
      class={cls}
      render={(attrs: Record<string, any>) => <div {...attrs} aria-current={current as never} />}
    >
      {(_values: GridListItemRenderProps) => (
        <Provider token={ItemCardCollectionContext} value={NO_COLLECTION}>
          {children as never}
        </Provider>
      )}
    </GridListItemPrimitive>
  );
}

export { ItemCardRow };
export type { ItemCardRowProps };
