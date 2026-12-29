import { floorOfRoom } from "@rivetjs/cdk/home-plan";
import { tick } from "@rivetjs/cdk/gestures";
import { signal, untrack } from "@rivetjs/reactivity";

import type { HomePlanView } from "./context.ts";
import type { FocusMoves } from "./focus-moves.ts";
import type { Where } from "./where.ts";

/** What people can do with a home, each with its tick and its focus. */
export interface HomeMoves {
  /** Whether somebody went somewhere. From then on a screen reader hears where. */
  hasMoved: () => boolean;
  /** Goes into a room, or with `null` back out of it. */
  goToRoom: (id: string | null) => void;
  /** Goes to a floor. An open room is left, and all floors come together. */
  showFloor: (id: string) => void;
  /** Slides all floors apart, or together again. */
  showWhole: (isWhole: boolean) => void;
  /** Lays the home flat or lets it stand up. */
  turnInto: (view: HomePlanView) => void;
  /** Takes the floor where the house came to rest under a finger. */
  landOnFloor: (id: string) => void;
}

/** Whether an element is still there to have the focus. */
const isThere = (held: HTMLElement): boolean => held.isConnected && !held.hidden;

/** Creates what people can do with a home. */
export function createHomeMoves(where: Where, { focusNext }: FocusMoves): HomeMoves {
  const hasMoved = signal(false);

  const moves: HomeMoves = {
    hasMoved,
    goToRoom(next) {
      const before = untrack(where.room);
      if (next === before) return;
      tick(8);
      focusNext(
        next === null
          ? `[data-home-plan-room="${CSS.escape(before ?? "")}"]:enabled:not([hidden])`
          : "[data-home-plan-back]:enabled",
        // Something of a layer in the open room is still there.
        (held) => held.matches("[data-home-plan-thing]:not([hidden]), [data-home-plan-pick]"),
      );
      const house = untrack(where.house);
      if (house && next !== null) {
        where.setWhole(false);
        const own = floorOfRoom(house, next);
        if (own) where.setFloor(own.id);
      }
      where.setRoom(next);
    },
    showFloor(id) {
      const { house, room, isWhole, floor } = where;
      if (!untrack(house) || untrack(() => room() === null && !isWhole() && floor()?.id === id)) return;
      tick(8);
      focusNext(
        `[data-home-plan-pick="${CSS.escape(id)}"]:enabled`,
        (held) => isThere(held) && !held.matches("[data-home-plan-stairs]"),
      );
      hasMoved.set(true);
      where.setWhole(false);
      where.setRoom(null);
      where.setFloor(id);
    },
    showWhole(next) {
      if (next === untrack(where.isWhole) || untrack(where.floors).length < 2) return;
      tick(8);
      hasMoved.set(true);
      if (next) {
        focusNext("[data-home-plan-whole]:enabled", isThere);
        where.setRoom(null);
      }
      where.setWhole(next);
    },
    turnInto(next) {
      where.setWhole(false);
      if (next === untrack(where.view)) return;
      tick(8);
      where.setView(next);
    },
    landOnFloor(id) {
      tick(8);
      hasMoved.set(true);
      where.setFloor(id);
    },
  };
  return moves;
}
