// Ported from HeroUI v3.2.6 packages/react/src/components/breadcrumbs/breadcrumbs.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  Breadcrumb as BreadcrumbPrimitive,
  Breadcrumbs as BreadcrumbsPrimitive,
} from "@rivetjs/cdk/breadcrumbs";
import type {
  BreadcrumbProps as BreadcrumbPrimitiveProps,
  BreadcrumbRenderProps,
  BreadcrumbsOverflowItem,
  BreadcrumbsProps as BreadcrumbsPrimitiveProps,
} from "@rivetjs/cdk/breadcrumbs";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { ChevronRight } from "lucide";

import type { BreadcrumbsVariants } from "../../../styles/src/components/breadcrumbs/index.ts";
import { breadcrumbsVariants } from "../../../styles/src/components/breadcrumbs/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import type { LinkRootProps } from "../link/link.tsx";
import { LinkRoot as Link } from "../link/link.tsx";

/** What stands between two entries. A function returns a new one for each entry. */
type BreadcrumbsSeparator = Content | (() => Content);

/** What a function child of an entry gets, to draw the entry another way. */
interface BreadcrumbsItemRenderProps extends BreadcrumbRenderProps {
  /** Returns the separator after this entry: the one of the root, or our arrow. */
  separator: () => Content;
}

/** What the root shares with its entries. Empty for entries that stand outside of a `Breadcrumbs`. */
type BreadcrumbsContext = {
  /** Set inside of a `Breadcrumbs`: entries outside of one take only the classes of the app. */
  inBreadcrumbs?: boolean;
  /** The separator that the app gave, `undefined` for our arrow. */
  separator?: BreadcrumbsSeparator;
};

/** Connects the root with the entries inside. */
const BreadcrumbsContext = createContext<BreadcrumbsContext>({});

/** The functions that give the class of each part. */
type BreadcrumbsSlots = ReturnType<typeof breadcrumbsVariants>;
let SLOTS: BreadcrumbsSlots | undefined;
/** The classes of all parts, made once for the first breadcrumbs of the page. */
const breadcrumbsSlots = (): BreadcrumbsSlots => (SLOTS ??= breadcrumbsVariants({}));
/** The classes for an entry, `undefined` outside of a `Breadcrumbs`. */
const slotsOf = (context: BreadcrumbsContext): BreadcrumbsSlots | undefined =>
  context.inBreadcrumbs ? breadcrumbsSlots() : undefined;

/** The separator of the app for one entry. An element is copied, because it can only stand in one place. */
function ownSeparator(separator: BreadcrumbsSeparator): Content {
  if (typeof separator === "function") return (separator as () => Content)();
  const isElement = typeof Node !== "undefined" && (separator as unknown) instanceof Node;
  return isElement ? ((separator as unknown as Node).cloneNode(true) as never) : separator;
}

/** The separator after an entry: our arrow, or the one that the app gave to the root. */
function separatorOf(context: BreadcrumbsContext): Content {
  const separator = context.separator;
  if (!separator)
    return (
      <Icon
        icon={ChevronRight}
        size={16}
        class={slotsOf(context)?.separator()}
        data-slot="breadcrumbs-separator"
      />
    );
  const node = ownSeparator(separator);
  return (
    <span class={slotsOf(context)?.separator()} data-slot="breadcrumbs-separator">
      {node as never}
    </span>
  );
}

/** Props of the whole row: its entries as children or as `items`, and what stands between them. */
interface BreadcrumbsRootProps<T = object> extends BreadcrumbsPrimitiveProps<T>, BreadcrumbsVariants {
  /** What stands between two entries. A function returns a new one for each entry. @default an arrow */
  separator?: BreadcrumbsSeparator;
}

/** One entry of `items`, when no function draws the entries. */
interface BreadcrumbsItemData {
  /**
   * Tells the entry apart from the others, for a list whose order changes.
   * @default its place in the list
   */
  id?: string | number;
  /** The words of the entry, also in the menu of folded entries. */
  label: string;
  /** The address of the page that the entry leads to. */
  href?: string;
  /** Keeps people from following this entry. */
  isDisabled?: boolean;
}

/**
 * Gives every entry an `id`: its place in the list where the app gave none, so that a new label or address
 * keeps the element. When another entry has that number as its `id`, a `#` goes before it.
 */
const keyedItems = (items: Iterable<BreadcrumbsItemData> | undefined): BreadcrumbsItemData[] | undefined => {
  if (items === undefined) return undefined;
  const list = Array.from(items);
  const taken = new Set<string>();
  for (const item of list) if (item.id != null) taken.add(String(item.id));
  return list.map((item, index) => {
    if (item.id != null) return item;
    let id: string | number = index;
    while (taken.has(String(id))) id = `#${id}`;
    taken.add(String(id));
    return { ...item, id };
  });
};

/** The way from the start page to this one, as a row of links. The last entry is the page itself. */
const BreadcrumbsRoot = <T extends object = object>(props: BreadcrumbsRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as BreadcrumbsRootProps<object>, [
    "children",
    "class",
    "separator",
    "renderOverflow",
  ]);
  const context: BreadcrumbsContext = hasLiveProp(local, ["separator"])
    ? {
        inBreadcrumbs: true,
        /** Read by the entries when asked, so a live prop changes them in place. */
        get separator() {
          return local.separator;
        },
      }
    : { inBreadcrumbs: true, separator: local.separator };
  const cls = composeSlotClassName(breadcrumbsSlots().base, local.class);
  const userOverflow = local.renderOverflow;
  /** The entry in place of the folded ones, with a separator after it as every other entry. */
  const renderOverflow = (items: BreadcrumbsOverflowItem[]): Content => (
    <>
      {userOverflow?.(items) as never}
      {separatorOf(context) as never}
    </>
  );
  const overflowClass = breadcrumbsSlots().item();
  /** Draws one entry of `items`. Made here and not outside, because a page from the server keeps it. */
  const renderItem = (item: BreadcrumbsItemData): Content => (
    <BreadcrumbsItem href={item.href} isDisabled={item.isDisabled}>
      {item.label}
    </BreadcrumbsItem>
  );
  /** The entries of `items` as they are now, each with an `id`. */
  const itemsOf = () => keyedItems(rest.items as Iterable<BreadcrumbsItemData> | undefined);
  /** The entries for the cdk part. A live list goes on as a function, because a plain one is read once. */
  const givenItems = () => {
    if (local.children !== undefined) return rest.items;
    return hasLiveProp(rest, ["items"]) ? itemsOf : itemsOf();
  };
  /** The row itself, made inside of the provider so that its entries find the context. */
  const content = () => (
    <BreadcrumbsPrimitive
      data-slot="breadcrumbs"
      renderOverflow={renderOverflow}
      overflowClass={overflowClass}
      {...(rest as BreadcrumbsPrimitiveProps<object>)}
      class={cls}
      items={givenItems() as never}
      children={(local.children ?? (rest.items !== undefined ? renderItem : undefined)) as never}
    />
  );

  return (
    <Provider token={BreadcrumbsContext} value={context}>
      {content()}
    </Provider>
  );
};

/** Props of one entry of the row. */
interface BreadcrumbsItemProps extends Omit<BreadcrumbPrimitiveProps, "children"> {
  /** What stands in the link, or a function that draws link and separator itself. */
  children?: Content | ((values: BreadcrumbsItemRenderProps) => Content);
}

/** Props of one entry, together with those of the link in it, such as `href`. */
type BreadcrumbsItemAllProps = BreadcrumbsItemProps &
  Omit<LinkRootProps, "class" | "children" | "render" | "style">;

/** One entry: a link with the separator after it. The last one is the page itself and has no separator. */
const BreadcrumbsItem = (props: BreadcrumbsItemAllProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const children = local.children;
  /** The name of the entry in the menu of folded entries. */
  const textValue =
    typeof children === "string" || typeof children === "number" ? String(children) : undefined;

  // The context is read where the entry is drawn: this body also runs when the list only counts its entries.
  /** Our class and the one of the app, which may depend on the state of the entry. */
  const cls = (values: BreadcrumbRenderProps): string =>
    renderClass(
      composeTwRenderProps(local.class as never, slotsOf(useContext(BreadcrumbsContext))?.item()) as
        string | ((v: BreadcrumbRenderProps) => string),
      values,
    );

  return (
    <BreadcrumbPrimitive
      class={cls as never}
      data-slot="breadcrumbs-item"
      textValue={textValue}
      {...(rest as BreadcrumbPrimitiveProps)}
    >
      {(values: BreadcrumbRenderProps) => {
        const context = useContext(BreadcrumbsContext);
        /** The separator after this entry, made anew at each call. */
        const renderSeparator = (): Content => separatorOf(context);
        if (typeof local.children === "function" && !isSlot(local.children)) {
          return (local.children as (v: BreadcrumbsItemRenderProps) => Content)({
            isCurrent: values.isCurrent,
            isDisabled: values.isDisabled,
            separator: renderSeparator,
          });
        }

        return (
          <>
            <Link class={slotsOf(context)?.link()} {...(rest as LinkRootProps)}>
              {local.children as never}
            </Link>
            {() => (!values.isCurrent() ? renderSeparator() : null)}
          </>
        );
      }}
    </BreadcrumbPrimitive>
  );
};

export { BreadcrumbsRoot, BreadcrumbsItem };

export type {
  BreadcrumbsRootProps,
  BreadcrumbsItemData,
  BreadcrumbsItemProps,
  BreadcrumbsItemAllProps,
  BreadcrumbsItemRenderProps,
  BreadcrumbsSeparator,
  BreadcrumbsOverflowItem,
};
