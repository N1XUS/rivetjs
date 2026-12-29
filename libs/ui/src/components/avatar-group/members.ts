import { getOwner, onCleanup, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

/** The signals that a group changes when avatars come and go. The root makes them, so that the server sends their values along. */
export interface MemberSignals {
  /** How many avatars are in the group, also those beyond `max`. */
  total: Signal<number>;
  /** Goes up when avatars have moved to another place in the row. */
  order: Signal<number>;
  /** How many `Count` parts the app wrote itself. */
  ownCounts: Signal<number>;
}

/** The avatars of a group, which sign in one after the other as they are made. */
export interface Members {
  /** Takes an avatar in and gives it its id. It leaves again when it is gone from the page. */
  register: () => number;
  /** Takes a `Count` of the app in, until it is gone from the page. */
  registerCount: () => void;
  /** Whether an avatar is among the first `max`, or all are shown. Tracked, as avatars before it may leave. */
  isVisible: (id: number, max: number | undefined) => boolean;
  /** Forgets all avatars and counts, before the children are made and sign in again. */
  startOver: () => void;
}

/** Keeps the avatars of one group in their order. */
export function createMembers({ total, order, ownCounts }: MemberSignals): Members {
  let ids: number[] = [];
  let places = new Map<number, number>();
  // Never starts over, so that a late farewell of an old avatar does not remove a new one.
  let latestId = 0;

  /** Takes an avatar out and moves the ones behind it up. */
  const leave = (id: number): void => {
    const place = ids.indexOf(id);
    if (place < 0) return;
    ids.splice(place, 1);
    places.delete(id);
    for (let i = place; i < ids.length; i++) places.set(ids[i]!, i);
    total.set(ids.length);
    order.set(untrack(order) + 1);
  };

  const members: Members = {
    register() {
      const id = ++latestId;
      places.set(id, ids.push(id) - 1);
      total.set(ids.length);
      if (getOwner() !== null) onCleanup(() => leave(id));
      return id;
    },
    registerCount() {
      ownCounts.set(untrack(ownCounts) + 1);
      if (getOwner() !== null) onCleanup(() => ownCounts.set(untrack(ownCounts) - 1));
    },
    isVisible(id, max) {
      order();
      return max == null || (places.get(id) ?? Infinity) < Math.max(0, max);
    },
    startOver() {
      ids = [];
      places = new Map();
      total.set(0);
      order.set(untrack(order) + 1);
      ownCounts.set(0);
    },
  };
  return members;
}
