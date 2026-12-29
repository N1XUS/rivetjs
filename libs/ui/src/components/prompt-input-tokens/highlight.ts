import { measureAnchor } from "./caret-box.ts";
import type { TokenStore } from "./store.ts";

/** The option that Enter would pick, and the place of the suggestions. */
export interface TokenHighlight {
  /** Highlights and measures again, once the page has followed a change. */
  settle(): void;
  /** Measures where the suggestions go. */
  measure(): void;
  /** Highlights the next option or the one before. */
  move(step: 1 | -1): void;
  /** Finds the option that Enter picks. */
  current(): HTMLElement | undefined;
}

/** Creates the highlight. The focus stays in the field, and `aria-activedescendant` says which option is meant. */
export function createHighlight(store: TokenStore): TokenHighlight {
  const { activeId, anchor, listId } = store;
  /** The trigger and the query that the highlight was last set for. */
  let highlighted: string | null = null;

  /** Finds the list of suggestions, if it is in the page. */
  const listbox = (): HTMLElement | null => store.input?.ownerDocument.getElementById(listId) ?? null;
  /** Finds the options that can be picked. */
  const options = (): HTMLElement[] => [
    ...(listbox()?.querySelectorAll<HTMLElement>('[role="option"]:not([aria-disabled="true"])') ?? []),
  ];

  const highlight: TokenHighlight = {
    settle: () =>
      queueMicrotask(() => {
        const active = store.match();
        const key = active ? `${active.start}:${active.query}` : null;
        const items = options();
        // A new query highlights its first option, the same one keeps an option that is still there.
        const isKept = key === highlighted && items.some((item) => item.id === activeId());
        if (!isKept) activeId.set(items[0]?.id ?? null);
        highlighted = key;
        highlight.measure();
      }),
    measure() {
      const list = listbox();
      const active = store.match();
      if (!store.input || !list || !active) return;
      // At the trigger, so that the list stays put while the query is typed.
      const next = measureAnchor(store.input, list, active.start);
      if (next) anchor.set(next);
    },
    move(step) {
      const items = options();
      if (!items.length) return;
      const index = items.findIndex((item) => item.id === activeId());
      const start = step > 0 ? -1 : items.length;
      const next = items[((index < 0 ? start : index) + step + items.length) % items.length]!;
      activeId.set(next.id);
      next.scrollIntoView?.({ block: "nearest" });
    },
    current() {
      const items = options();
      return items.find((item) => item.id === activeId()) ?? items[0];
    },
  };
  return highlight;
}
