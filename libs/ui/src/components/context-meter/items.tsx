import { signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { contextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
import { moveRows } from "../../utils/list-motion.ts";
import { AnimatedNumberRoot } from "../animated-number/animated-number.tsx";
import { CloseButtonRoot } from "../close-button/close-button.tsx";
import { useMeter } from "./context.ts";
import type { ContextItem } from "./types.ts";

const SLOTS = contextMeterVariants();

/** Props of the list under the row of a part. */
interface ContextMeterItemsProps {
  /** Id of the part whose items are listed. */
  id: string;
}

/** What a part is made of. An item that can go has a button for it. */
export const ContextMeterItems = (props: ContextMeterItemsProps): JSX.Element => {
  const { partOf, label, tokensText, remove } = useMeter("ContextMeter.Items");
  const list = createRef<HTMLUListElement>();
  const isReady = signal(false);
  /** Finds an item of this part, undefined once it is gone. */
  const itemOf = (id: string): ContextItem | undefined =>
    partOf(props.id)?.items?.find((item) => item.id === id);
  const beforeRowsChange = moveRows(undefined, () => true);
  // Rows that are there from the start do not unfold one by one; later ones do.
  clientEffect(() => {
    const frame = requestAnimationFrame(() => isReady.set(true));
    return () => cancelAnimationFrame(frame);
  });

  /** Asks the app to take an item out, and keeps the focus near its place. */
  const takeOut = (id: string, button: Element): void => {
    const item = itemOf(id);
    const rows = list();
    if (!item || !rows) return;
    const row = button.closest("li");
    const hadFocus = !!row?.contains(document.activeElement);
    const nextFocus = row && nearestButton(row, rows);
    beforeRowsChange({ rows });
    remove!(partOf(props.id)!, item);
    if (hadFocus) nextFocus?.focus({ preventScroll: true });
  };
  return (
    <ul ref={list} class={SLOTS.items()} data-slot="context-meter-items">
      <For each={(partOf(props.id)?.items ?? []).map(({ id }) => id)} by={(id) => id}>
        {(id) => (
          <li class={SLOTS.item()} data-key={id()} data-fresh={untrack(isReady) ? "true" : undefined}>
            <span class={SLOTS.name()}>
              <span>{itemOf(id())?.name}</span>
            </span>
            <AnimatedNumberRoot
              class={SLOTS.amount()}
              value={itemOf(id())?.tokens ?? 0}
              formatText={tokensText}
            />
            {remove && itemOf(id())?.isRemovable ? (
              <CloseButtonRoot
                class={SLOTS.remove()}
                aria-label={label("remove")(itemOf(id())!.name)}
                onPress={(event) => takeOut(id(), event.target as Element)}
              />
            ) : null}
          </li>
        )}
      </For>
      {partOf(props.id)?.note ? (
        <li class={SLOTS.item()}>
          <span class={SLOTS.name()}>
            <span>{partOf(props.id)!.note}</span>
          </span>
        </li>
      ) : null}
    </ul>
  );
};

/** Finds where the focus goes when a row leaves: the row after it, before it, or the part itself. */
const nearestButton = (row: Element, rows: Element): HTMLElement | null | undefined =>
  row.nextElementSibling?.querySelector("button") ??
  row.previousElementSibling?.querySelector("button") ??
  rows.closest('[data-slot="context-meter-part"]')?.querySelector("button");
