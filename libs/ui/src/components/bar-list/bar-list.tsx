import { flipAllowed } from "@rivetjs/cdk/flip";
import { createContext, signal, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, For, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { DEV } from "#dev";

import { barListVariants } from "../../../styles/src/components/bar-list/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderedProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { NumberValueRoot } from "../number-value/number-value.tsx";
import type { NumberValueFormatProps } from "../number-value/number-value.tsx";

import { moveRows } from "./move-rows.ts";

const SLOTS = barListVariants();

/** What a link gets besides its address: `target`, `rel`, `hreflang`, `aria-current`, … */
type BarListLinkProps = Omit<JSX.IntrinsicElements["a"], "href" | "class" | "children">;

/** One row of `items`, with what it shows and where it leads. */
interface BarListEntry {
  /** Name of the row, which stands on its bar. */
  label: string;
  /** Size of the row. The bar shows it as a share of the largest one. */
  value: number;
  /** Address of the page that the row leads to. Makes the row a link. */
  href?: string;
  /** Attributes of that link, `onClick` too. */
  linkProps?: BarListLinkProps;
  /** Makes a row without `href` a button, e.g. to filter by it. */
  onPress?: () => void;
  /** Names the row when two rows share a label. @default the label */
  id?: string;
  /** Stands before the label: a lucide `Icon`, an avatar, a flag image. */
  icon?: Content;
}

/** How the values are written, the same options as on `NumberValue`. */
type BarListFormat = Omit<NumberValueFormatProps, "value">;

/** What the list tells its rows. */
interface BarListContextValue {
  /** The value that fills a whole bar. */
  max: () => number;
  /** How the app wants the values written. */
  format: () => BarListFormat | undefined;
  /** Says once that hand-written rows have nothing to compare with. */
  warn: (() => void) | false;
}

/** Connects the list with the rows inside. */
const BarListContext = createContext<BarListContextValue | null>(null);

/** Props of the list: its rows, their order and how values look. */
interface BarListRootProps extends Omit<JSX.IntrinsicElements["ol"], "class" | "children"> {
  /** The rows. Without it, `BarList.Item` children in the order you write them. */
  items?: readonly BarListEntry[];
  /** Which value stands first. `"none"` keeps the order of `items`. @default "descending" */
  sort?: "descending" | "ascending" | "none";
  /** The value of a full bar. @default the largest value of `items` */
  max?: number;
  /** Format of the values, as on `NumberValue`: `{ style: "percent" }`, `{ notation: "compact" }`. */
  format?: BarListFormat;
  /** Draws the value of a row, e.g. with `AnimatedNumber`. `item` is an accessor. */
  renderValue?: (item: () => BarListEntry) => Content;
  /** `false`: rows jump to their new place. @default true */
  isAnimated?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** With `items`: a function that draws one row as a `BarList.Item`; order and motion stay. Without: your `BarList.Item`s. */
  children?: Content | ((item: () => BarListEntry, index: () => number) => Content);
}

/** What a row keeps its element by while the order changes. */
const keyOf = (item: BarListEntry): string => item.id ?? item.label;

/** The rows in the order they are shown, the given array stays as it is. */
const sortOf = (items: readonly BarListEntry[], sort: BarListRootProps["sort"]): readonly BarListEntry[] => {
  if (sort === "none") return items;
  const direction = sort === "ascending" ? 1 : -1;
  return [...items].sort((a, b) => direction * (a.value - b.value));
};

/** A ranked list with a bar behind each row. Rows travel to their new place when the values change. */
const BarListRoot = (props: BarListRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "format",
    "isAnimated",
    "items",
    "max",
    "ref",
    "renderValue",
    "sort",
  ]);
  /** The rows as the app gives them now. */
  const items = (): readonly BarListEntry[] => local.items ?? [];
  /** Keys of the rows in the order the values ask for. */
  const nextOrder = (): string[] => sortOf(items(), local.sort).map(keyOf);
  // The order on screen. It follows the values in an effect, so that the old places can be measured first.
  const order = signal<string[]>(untrack(nextOrder));
  const element = createRef<HTMLOListElement>();
  // A row that is gone from `items` stays readable until `order` drops it.
  const known = new Map<string, BarListEntry>();
  /**
   * Keys of the rows on screen. The list goes by key, not by item: a row of the server whose item is another object by now
   * would be made again, under a finger too.
   */
  const keys = (): string[] => {
    for (const item of items()) known.set(keyOf(item), item);
    return order().filter((key) => known.has(key));
  };
  /** Reads the item of a row, always its latest version. */
  const itemOf =
    (key: string): (() => BarListEntry) =>
    () =>
      items().find((item) => keyOf(item) === key) ?? known.get(key)!;
  const drawRow =
    typeof local.children === "function" && !isSlot(local.children) ? local.children : undefined;
  let hasWarned = false;
  /** Tells the developer once that the bars have nothing to compare with. */
  const warn =
    DEV &&
    (() => {
      if (hasWarned || local.items || local.max !== undefined) return;
      hasWarned = true;
      console.warn(
        "[rivet ui] BarList: hand-written rows need `max` on the list, the value of a full bar. Without it every bar is empty.",
      );
    });
  /** The value of a full bar: the given one, else the largest. */
  const max = (): number => local.max ?? items().reduce((most, item) => Math.max(most, item.value), 0);

  clientEffect(
    () => {
      const next = nextOrder();
      const list = element();
      untrack(() => {
        if (next.join("\n") === order().join("\n")) return;
        if (!list || !flipAllowed(local.isAnimated)) return void order.set(next);
        moveRows(list, () => order.set(next));
      });
    },
    { when: "interaction" },
  );

  return (
    <Provider token={BarListContext} value={{ max, format: () => local.format, warn }}>
      <ol
        {...rest}
        ref={(list) => {
          bindRef(list, element as never);
          bindRef(list, local.ref as never);
        }}
        class={composeSlotClassName(SLOTS.base, local.class)}
        data-count={local.items ? items().length : undefined}
        data-slot="bar-list"
        role="list"
      >
        {local.items ? (
          <For each={keys} by={(key: string) => key}>
            {(key: () => string, index: () => number) => {
              const item = itemOf(untrack(key));
              if (drawRow) return drawRow(item, index) as never;
              if (local.renderValue)
                return (
                  <BarListItem
                    icon={item().icon}
                    href={item().href}
                    linkProps={item().linkProps}
                    onPress={item().onPress}
                    label={item().label}
                    value={item().value}
                  >
                    {local.renderValue(item)}
                  </BarListItem>
                );
              return (
                <BarListItem
                  icon={item().icon}
                  href={item().href}
                  linkProps={item().linkProps}
                  onPress={item().onPress}
                  label={item().label}
                  value={item().value}
                />
              );
            }}
          </For>
        ) : (
          (local.children as Content)
        )}
      </ol>
    </Provider>
  );
};

/** Props of one row that you write yourself. */
interface BarListItemProps extends Omit<JSX.IntrinsicElements["li"], "class" | "children" | "value"> {
  /** Name of the row, a text or content of yours. */
  label: Content;
  /** Size of the row, which its bar shows as a share of the largest one. */
  value: number;
  /** Address of the page that the row leads to. Makes the row a link. */
  href?: string;
  /** Attributes of that link, `onClick` too. */
  linkProps?: BarListLinkProps;
  /** Makes a row without `href` a button, e.g. to filter by it. */
  onPress?: () => void;
  /** Draws the row element yourself, e.g. a router link: spread the props on one element, its content is in `children`. */
  render?: (props: DOMRenderedProps) => JSX.Element;
  /** Stands before the label: a lucide `Icon`, an avatar, a flag image. */
  icon?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Stands at the end in place of the value. @default the formatted `value` */
  children?: Content;
}

/** One row: a bar as long as its share, the label on it and the value at the end. */
const BarListItem = (props: BarListItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "href",
    "icon",
    "label",
    "linkProps",
    "onPress",
    "render",
    "value",
  ]);
  const list = useContext(BarListContext);
  /** Length of the bar from 0 to 1, with three decimals at most. */
  const share = (): number => {
    const max = list?.max() ?? 0;
    if (DEV && max <= 0 && local.value > 0 && list?.warn) list.warn();
    return max > 0 ? Math.round(Math.max(0, Math.min(1, local.value / max)) * 1000) / 1000 : 0;
  };
  /** What stands in the row, whichever element the row is. */
  const content = (): Content => (
    <>
      <span
        class={SLOTS.bar()}
        style={{ "--bar-list-share": share() }}
        aria-hidden="true"
        data-slot="bar-list-bar"
      />
      <span class={SLOTS.label()} data-slot="bar-list-label">
        {local.icon}
        <span class={SLOTS.text()}>{local.label}</span>
      </span>
      <span class={SLOTS.value()} data-slot="bar-list-value">
        {local.children ?? <NumberValueRoot {...(list?.format() ?? {})} value={() => local.value} />}
      </span>
    </>
  );
  // One condition in the other on purpose: a function would make the element again whenever a prop changes.
  return (
    <li {...rest} class={composeSlotClassName(SLOTS.item, local.class)} data-slot="bar-list-item">
      {local.render ? (
        local.render({
          ...(local.href ? { ...local.linkProps, href: local.href } : {}),
          ...(!local.href && local.onPress ? { onClick: () => local.onPress?.() } : {}),
          class: SLOTS.row(),
          "data-slot": "bar-list-row",
          children: content(),
        })
      ) : local.href ? (
        <a {...(local.linkProps ?? {})} class={SLOTS.row()} href={local.href} data-slot="bar-list-row">
          {content()}
        </a>
      ) : local.onPress ? (
        <button type="button" class={SLOTS.row()} onClick={() => local.onPress?.()} data-slot="bar-list-row">
          {content()}
        </button>
      ) : (
        <div class={SLOTS.row()} data-slot="bar-list-row">
          {content()}
        </div>
      )}
    </li>
  );
};

export { BarListItem, BarListRoot };
export type { BarListEntry, BarListFormat, BarListItemProps, BarListLinkProps, BarListRootProps };
