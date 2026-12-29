import { controllable } from "@rivetjs/cdk/interactions";
import { computed, signal } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";
import type { SwipedCard } from "./context.ts";
import type { CardDeckRootProps } from "./root.tsx";

/** Cards of the pile that are on the page. */
const DEPTH = 3;

/** Which cards are gone, which wait and which are on the page, see `createPile`. */
export type Pile<T> = ReturnType<typeof createPile<T>>;

/** An item that needs no `by`. */
interface WithId {
  /** What tells it from the others. */
  id?: unknown;
}

/** Our words for a screen reader when another card is on top. */
const announce = (name: string | undefined, position: number, total: number): string =>
  name === undefined ? "No cards left" : `${name}, ${position} of ${total}`;

/**
 * Knows the order of the cards. `swiped` is the whole state: the cards that are gone and where they went, the last one at the end. The
 * page holds the top three cards and the ones that are still flying.
 */
export function createPile<T>(props: CardDeckRootProps<T>) {
  /** Gives the key of an item: what `by` says, or its `id`. */
  const keyOf = (item: T): string => (props.by ? props.by(item) : String((item as WithId).id));
  const swiped = controllable<readonly SwipedCard[]>(
    accessorIfLive(props, "swiped") as CardDeckRootProps<T>["swiped"],
    props.defaultSwiped ?? [],
    (next) => props.onSwipedChange?.(next),
  );
  /** Thrown cards that are still in sight. */
  const flying = signal<ReadonlySet<string>>(new Set());
  const gone = computed(() => new Map(swiped.value().map((card) => [card.key, card.direction])));
  const waiting = computed(() => props.items.filter((item) => !gone().has(keyOf(item))));
  const places = computed(() => {
    const onPage = waiting().slice(0, DEPTH);
    return new Map(onPage.map((item, place) => [keyOf(item), place]));
  });
  // In the order of the items, so a card never moves in the page while it flies.
  const shown = computed(() =>
    props.items.filter((item) => {
      const key = keyOf(item);
      return places().has(key) || (gone().has(key) && flying().has(key));
    }),
  );
  /** Which card is on top, from `1`; one more than there are when none is left. */
  const position = (): number => props.items.length - waiting().length + 1;
  const said = computed(() => {
    const [item] = waiting();
    const name = item === undefined ? undefined : props.textValue(item);
    return (props.announcement ?? announce)(name, position(), props.items.length);
  });

  return {
    keyOf,
    swiped,
    flying,
    gone,
    waiting,
    places,
    shown,
    position,
    /** What a screen reader hears when another card is on top. */
    said,
  };
}
