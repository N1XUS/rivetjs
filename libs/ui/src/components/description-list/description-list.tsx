import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { descriptionListVariants } from "../../../styles/src/components/description-list/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = descriptionListVariants();
const EMPHASIZED = descriptionListVariants({ isEmphasized: true });

/** The attributes of an element, with a plain string as `class`. */
type Props<E extends keyof JSX.IntrinsicElements> = Omit<JSX.IntrinsicElements[E], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props of the list, which holds the rows. */
type DescriptionListRootProps = Props<"dl">;

/** Rows of a name and its value, such as the sums of an order or the data of a product. */
const DescriptionListRoot = (props: DescriptionListRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <dl class={composeSlotClassName(SLOTS.base, local.class)} data-slot="description-list" {...rest}>
      {local.children}
    </dl>
  );
};

/** Props of one row, a name and its value. */
interface DescriptionListItemProps extends Props<"div"> {
  /** Marks the row that counts most, such as the total: both sides bold. @default false */
  isEmphasized?: boolean;
}

/** One row. The value goes below the name when both do not fit side by side. */
const DescriptionListItem = (props: DescriptionListItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isEmphasized"]);
  return (
    <div
      class={composeSlotClassName((local.isEmphasized ? EMPHASIZED : SLOTS).item, local.class)}
      data-slot="description-list-item"
      data-emphasized={local.isEmphasized ? "" : undefined}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** The name at the start of a row, such as "Shipping". */
const DescriptionListTerm = (props: Props<"dt">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <dt class={composeSlotClassName(SLOTS.term, local.class)} data-slot="description-list-term" {...rest}>
      {local.children}
    </dt>
  );
};

/** The value at the end of a row. Figures stand exactly below each other. */
const DescriptionListDetails = (props: Props<"dd">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <dd
      class={composeSlotClassName(SLOTS.details, local.class)}
      data-slot="description-list-details"
      {...rest}
    >
      {local.children}
    </dd>
  );
};

export { DescriptionListRoot, DescriptionListItem, DescriptionListTerm, DescriptionListDetails };
export type { DescriptionListRootProps, DescriptionListItemProps };
/** Props of the name at the start of a row. */
export type DescriptionListTermProps = Props<"dt">;
/** Props of the value at the end of a row. */
export type DescriptionListDetailsProps = Props<"dd">;
