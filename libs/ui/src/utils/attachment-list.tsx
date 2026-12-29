// The files of a composer or of a message, drawn from `items`: when one comes or goes the others move to their new places
// (`wrap-motion.ts`). Files written by hand stand in the same element and change at once.
import { untrack } from "@rivetjs/reactivity";
import { For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { moveTags } from "./wrap-motion.ts";

export interface AttachmentItemsProps<T> {
  /** The files. With it, `children` is a function that draws one. Value, Signal or accessor. */
  items?: readonly T[] | (() => readonly T[]);
  /** What a file is known by. @default its `id`, else its `name` */
  getKey?: (item: T) => string | number;
  children?: Content | ((item: T) => Content);
  /** Whether files move when one comes or goes. @default true */
  isAnimated?: boolean;
}

interface AttachmentListProps extends AttachmentItemsProps<unknown> {
  class: string;
  /** Selector of the box whose lower part follows the height of the list. */
  frame: string;
  /** One row that scrolls sideways: the new file is scrolled into view. */
  isRow?: boolean;
}

const isServer = typeof document === "undefined";

const keyOf = (item: unknown): string | number => {
  const { id, name } = item as { id?: string | number; name?: string };
  return id ?? name ?? String(item);
};

/** Scrolls a row to its end, where the new file is. */
const showLast = (rows: HTMLElement): void => {
  const row = rows.parentElement;
  if (!row || row.scrollWidth <= row.clientWidth) return;
  const isRtl = getComputedStyle(row).direction === "rtl";
  const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
  row.scrollTo({ left: (row.scrollWidth - row.clientWidth) * (isRtl ? -1 : 1), behavior: isStill ? "instant" : "smooth" });
};

/** With the keyboard: the button of the next file takes the focus of the one that goes, after the last file the field does. */
const keepFocus = (rows: HTMLElement): void => {
  const held = rows.ownerDocument.activeElement;
  if (!held || !rows.contains(held) || !held.matches(":focus-visible")) return;
  const at = [...rows.children].findIndex((row) => row.contains(held));
  queueMicrotask(() =>
    queueMicrotask(() => {
      if (held.isConnected) return;
      const next = (rows.children[at] ?? rows.lastElementChild)?.querySelector<HTMLElement>("button");
      (next ?? rows.closest("[data-slot=prompt-input]")?.querySelector<HTMLElement>("textarea"))?.focus();
    }),
  );
};

export const AttachmentList = (props: AttachmentListProps): JSX.Element => {
  const list = createRef<HTMLDivElement>();
  const draw = props.children;
  const isDrawn = typeof draw === "function" && !isSlot(draw);
  const getKey = props.getKey ?? keyOf;
  const move = isDrawn && untrack(() => props.isAnimated) !== false ? moveTags(props.frame, () => props.isAnimated) : undefined;
  const isRow = props.isRow;
  let count = -1;
  const each = (): readonly unknown[] => {
    const { items } = props;
    const files = (typeof items === "function" ? items() : items) ?? [];
    const rows = untrack(list);
    if (rows) {
      keepFocus(rows);
      const isMore = files.length > (count < 0 ? rows.children.length : count);
      if (move) untrack(() => move({ rows }));
      // After the motion has read where the files stand now.
      if (isRow && isMore) queueMicrotask(() => queueMicrotask(() => showLast(rows)));
    }
    count = files.length;
    return files;
  };
  return (
    <div class={props.class} ref={list} data-attachment-list="" data-wrap-motion={move ? "" : undefined}>
      {isDrawn ? (
        <For each={each} by={(item: unknown) => getKey(item)}>
          {(item: () => unknown) => {
            // A new object under the same key (an upload that goes on) draws the file again.
            const row = () => (draw as (item: unknown) => Content)(item());
            return (isServer ? row() : row) as never;
          }}
        </For>
      ) : (
        (draw as Content)
      )}
    </div>
  );
};
