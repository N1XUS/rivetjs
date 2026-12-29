import { signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { For, mount } from "@rivetjs/runtime/dom";

import { Tooltip } from "../tooltip/index.ts";
import type { RowNames, RowNameProps } from "./row-names.ts";

/** The tooltips once their code is on the page. */
export type NamesView = RowNames;

/** One name that is read, or on its way out. */
interface ShownName {
  /** The item it belongs to. */
  item: HTMLElement;
  /** The word beside the icon. */
  name: string;
  /** Whether it stays; a tooltip that is let go still needs a moment to leave. */
  isOpen: Signal<boolean>;
}

/** How many tooltips are kept at once: the one that is read, and those that are still leaving. */
const KEPT = 3;

/** Pixels between an icon and its name, which stands clear of the edge of the menu. */
const GAP = 12;

/** Puts the tooltips of a menu on the page. Each name is a `Tooltip` of its own, so one slides into the next as it does everywhere else. */
export function mountNames(root: HTMLElement, props: RowNameProps): NamesView {
  const names = signal<readonly ShownName[]>([]);
  const host = root.ownerDocument.createElement("div");
  host.hidden = true;
  root.append(host);

  /** Lets the name go that is read now. */
  const letGo = (): void => void untrack(names).at(-1)?.isOpen.set(false);

  const unmount = mount(
    () => (
      <For each={names()} by={(shown) => shown}>
        {(shown) => (
          <Tooltip isOpen={shown().isOpen()} onOpenChange={(isOpen) => shown().isOpen.set(isOpen)}>
            <Tooltip.Content placement="right" offset={GAP} {...props} triggerRef={() => shown().item}>
              {shown().name}
            </Tooltip.Content>
          </Tooltip>
        )}
      </For>
    ),
    host,
  );

  return {
    /** Lets the last name go, and shows the next one. */
    show(item, name) {
      letGo();
      if (item) names.set([...untrack(names).slice(1 - KEPT), { item, name, isOpen: signal(true) }]);
    },
    /** Takes everything off the page. */
    destroy() {
      unmount();
      host.remove();
    },
  };
}
