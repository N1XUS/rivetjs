import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ItemCardVariants } from "../../../styles/src/components/item-card/index.ts";
import { itemCardVariants } from "../../../styles/src/components/item-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusRoot } from "../status/status.tsx";
import { ITEM_CARD_ROW, ItemCardCollectionContext } from "./item-card-collection.ts";

const SLOTS = itemCardVariants();

/** Props of a part that is a `div`: icon, content and action. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};
/** Props of a part that is a `span`: title, description and indicator. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/**
 * Props of the card. `render` makes it a link or a button. Some props count only in an
 * `ItemCardGroupCollection`, whose cards people walk through with the keyboard.
 */
interface ItemCardRootProps extends DivProps, ItemCardVariants, DOMRenderProps<"div", undefined> {
  /** Marks the card that is open or playing now, also for screen readers. */
  isCurrent?: boolean | (() => boolean);
  /** In such a group: the name of the card as plain text, for screen readers and for finding it by typing. */
  textValue?: string;
  /** In such a group: keeps people from choosing and opening this card. */
  isDisabled?: boolean;
  /** In such a group: called when somebody opens this card. The group hears it too, in its own `onAction`. */
  onAction?: () => void;
  /** In such a group: the address of the page that the card leads to. */
  href?: string;
}

// Outside of the component on purpose: a card without a live flag then needs no code in the browser.
/** The value of an attribute that is only there while its flag is set. */
const flag = (v: boolean | (() => boolean) | undefined): "true" | undefined =>
  (typeof v === "function" ? v() : v) ? "true" : undefined;

/** One row about one thing: icon, title with a description, and a switch or a button at the end. */
const ItemCardRoot = (props: ItemCardRootProps): JSX.Element => {
  // The group brings the row with it: a card that stands alone does not load the code of a list.
  const Row = useContext(ItemCardCollectionContext).inCollection ? ITEM_CARD_ROW.Row : undefined;
  if (Row) return <Row {...props} />;
  const [local, rest] = splitLive(props, [
    "class",
    "variant",
    "isCurrent",
    "textValue",
    "isDisabled",
    "onAction",
    "href",
  ]);
  return (
    <dom.div
      class={itemCardVariants({ variant: local.variant }).base({ class: local.class })}
      data-slot="item-card"
      aria-current={flag(local.isCurrent) as never}
      data-current={flag(local.isCurrent) as never}
      {...rest}
    />
  );
};

/** Makes a part that is only a `div` with a class of ours. */
const divPart =
  (slot: "icon" | "content" | "action", dataSlot: string) =>
  (props: DivProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };

/** Makes a part that is only a `span` with a class of ours. */
const spanPart =
  (slot: "title" | "description", dataSlot: string) =>
  (props: SpanProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <span class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </span>
    );
  };

/** The place at the start, for an icon, a picture or a face. */
const ItemCardIcon = divPart("icon", "item-card-icon");
/** The column in the middle, for title and description. */
const ItemCardContent = divPart("content", "item-card-content");
/** The place at the end, for a switch, a select or a button. */
const ItemCardAction = divPart("action", "item-card-action");
/** The name of the thing, the first line of the card. */
const ItemCardTitle = spanPart("title", "item-card-title");
/** The quieter line under the title, which says a little more. */
const ItemCardDescription = spanPart("description", "item-card-description");
/**
 * A mark at the card, such as unread, new or a number. Without children it is a dot. Draw it only while it
 * counts, and give a dot or an icon its name in `aria-label`, such as "Unread".
 */
const ItemCardIndicator = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span
      class={composeSlotClassName(SLOTS.indicator, local.class)}
      data-slot="item-card-indicator"
      role={rest["aria-label"] ? "img" : undefined}
      {...rest}
    >
      {local.children ?? <StatusRoot color="accent" />}
    </span>
  );
};

export {
  ItemCardRoot,
  ItemCardIcon,
  ItemCardContent,
  ItemCardTitle,
  ItemCardDescription,
  ItemCardAction,
  ItemCardIndicator,
};
export type { ItemCardRootProps, DivProps as ItemCardPartProps, SpanProps as ItemCardTextProps };
