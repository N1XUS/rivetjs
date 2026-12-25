// BarList: a ranked list with a bar behind each row. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - The server prints the final order, the bar widths and the values.
// - A new order: rows are keyed, their boxes are read before and after the change and `@rivetjs/cdk/flip` moves them. `order` is
//   the order on screen; it follows the items in an effect so the boxes can be read first. `data-count` reads the live items:
//   that read wakes the list on a resumed page.
import { animatingBoxes, captureBoxes, flipAllowed, playFlip } from "@rivetjs/cdk/flip";
import type { Box } from "@rivetjs/cdk/flip";
import { createContext, signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, For, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { barListVariants } from "../../../styles/src/components/bar-list/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { NumberValueRoot } from "../number-value/number-value.tsx";
import type { NumberValueFormatProps } from "../number-value/number-value.tsx";

const SLOTS = barListVariants();

/** One row of `items`. */
interface BarListEntry {
  label: string;
  value: number;
  /** Makes the row a link. */
  href?: string;
  /** Names the row when two rows share a label. @default the label */
  id?: string;
  /** Before the label: a lucide `Icon`, an avatar, a flag image. */
  icon?: Content;
}

type BarListFormat = Omit<NumberValueFormatProps, "value">;

interface BarListContextValue {
  max: () => number;
  format: () => BarListFormat | undefined;
}

const BarListContext = createContext<BarListContextValue | null>(null);

interface BarListRootProps extends Omit<JSX.IntrinsicElements["ol"], "class" | "children"> {
  /** The rows. Without it, `BarList.Item` children in the order you write them. */
  items?: readonly BarListEntry[];
  /** `"none"` keeps the order of `items`. @default "descending" */
  sort?: "descending" | "ascending" | "none";
  /** The value of a full bar. @default the largest value of `items` */
  max?: number;
  /** Format of the values, as on `NumberValue`: `{ style: "percent" }`, `{ notation: "compact" }`. */
  format?: BarListFormat;
  /** Draws the value of a row, e.g. with `AnimatedNumber`. `item` is an accessor. */
  renderValue?: (item: () => BarListEntry) => Content;
  /** `false`: rows jump to their new place. @default true */
  isAnimated?: boolean;
  class?: string;
  children?: Content;
}

const keyOf = (item: BarListEntry): string => item.id ?? item.label;

const sortOf = (items: readonly BarListEntry[], sort: BarListRootProps["sort"]): readonly BarListEntry[] =>
  sort === "none" ? items : [...items].sort((a, b) => (sort === "ascending" ? a.value - b.value : b.value - a.value));

const BarListRoot = (props: BarListRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "format", "isAnimated", "items", "max", "renderValue", "sort"]);
  const items = (): readonly BarListEntry[] => local.items ?? [];
  const nextOrder = (): string[] => sortOf(items(), local.sort).map(keyOf);
  const order = signal<string[]>(untrack(nextOrder));
  const element = createRef<HTMLOListElement>();
  // A row that is gone from `items` stays readable until `order` drops it.
  const known = new Map<string, BarListEntry>();
  const rows = (): BarListEntry[] => {
    for (const item of items()) known.set(keyOf(item), item);
    return order().flatMap((key) => known.get(key) ?? []);
  };
  const max = (): number => local.max ?? items().reduce((most, item) => Math.max(most, item.value), 0);

  clientEffect(
    () => {
      const next = nextOrder();
      const list = element();
      untrack(() => {
        if (next.join("\n") === order().join("\n")) return;
        if (!list || !flipAllowed(local.isAnimated)) return void order.set(next);
        const isRtl = getComputedStyle(list).direction === "rtl";
        const elements = (): HTMLElement[] => [...list.children] as HTMLElement[];
        // Rows on the way to their last place start from where they are now.
        const from = new Map<HTMLElement, Box>([...captureBoxes(elements(), list, isRtl), ...animatingBoxes(list, isRtl)]);
        order.set(next);
        // After the list has its new order, before the next paint.
        queueMicrotask(() => {
          for (const row of elements()) row.style.transform = "";
          const to = captureBoxes(elements(), list, isRtl);
          playFlip(
            list,
            [...to].flatMap(([el, box]) => (from.has(el) ? [{ el, from: from.get(el)!, to: box, base: "" }] : [])),
            { rtl: isRtl },
          );
        });
      });
    },
    { when: "interaction" },
  );

  return (
    <Provider token={BarListContext} value={{ max, format: () => local.format }}>
      <ol
        {...rest}
        ref={element}
        class={composeSlotClassName(SLOTS.base, local.class)}
        data-count={local.items ? items().length : undefined}
        data-slot="bar-list"
        role="list"
      >
        {local.items ? (
          <For each={rows} by={keyOf}>
            {(item: () => BarListEntry) =>
              local.renderValue ? (
                <BarListItem icon={item().icon} href={item().href} label={item().label} value={item().value}>
                  {local.renderValue(item)}
                </BarListItem>
              ) : (
                <BarListItem icon={item().icon} href={item().href} label={item().label} value={item().value} />
              )
            }
          </For>
        ) : (
          local.children
        )}
      </ol>
    </Provider>
  );
};

interface BarListItemProps extends Omit<JSX.IntrinsicElements["li"], "class" | "children" | "value"> {
  label: Content;
  value: number;
  /** Makes the row a link. */
  href?: string;
  /** Before the label. */
  icon?: Content;
  class?: string;
  /** Draws the value. @default the formatted `value` */
  children?: Content;
}

const BarListItem = (props: BarListItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "href", "icon", "label", "value"]);
  const list = useContext(BarListContext);
  const share = (): number => {
    const max = list?.max() ?? 0;
    return max > 0 ? Math.round(Math.max(0, Math.min(1, local.value / max)) * 1000) / 1000 : 0;
  };
  const content = (): Content => (
    <>
      <span class={SLOTS.bar()} style={{ "--bar-list-share": share() }} aria-hidden="true" data-slot="bar-list-bar" />
      <span class={SLOTS.label()} data-slot="bar-list-label">
        {local.icon}
        <span class={SLOTS.text()}>{local.label}</span>
      </span>
      <span class={SLOTS.value()} data-slot="bar-list-value">
        {local.children ?? <NumberValueRoot {...(list?.format() ?? {})} value={() => local.value} />}
      </span>
    </>
  );
  return (
    <li {...rest} class={composeSlotClassName(SLOTS.item, local.class)} data-slot="bar-list-item">
      {local.href ? (
        <a class={SLOTS.row()} href={local.href} data-slot="bar-list-row">
          {content()}
        </a>
      ) : (
        <div class={SLOTS.row()} data-slot="bar-list-row">
          {content()}
        </div>
      )}
    </li>
  );
};

export { BarListItem, BarListRoot };
export type { BarListEntry, BarListFormat, BarListItemProps, BarListRootProps };
