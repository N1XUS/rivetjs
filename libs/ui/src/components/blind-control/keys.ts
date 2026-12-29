import { pageKey } from "@rivetjs/cdk/keys";
import { untrack } from "@rivetjs/reactivity";

import { toShare } from "./values.ts";
import type { BlindValues } from "./values.ts";

/** Makes the keys of the level: up and down pull the blind, left and right turn its slats. */
export const createBlindKeys =
  (values: BlindValues) =>
  (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const isSideways = event.key === "ArrowRight" || event.key === "ArrowLeft";
    const level = isSideways ? undefined : levelAfter(pageKey(event), untrack(values.wanted));
    if (level !== undefined) {
      event.preventDefault();
      values.go(toShare(Math.round(level * 100) / 100));
    } else if (isSideways) {
      event.preventDefault();
      const isRtl = getComputedStyle(event.currentTarget as Element).direction === "rtl";
      const isForward = (event.key === "ArrowRight") !== isRtl;
      values.turnTo(toShare(Math.round((untrack(values.tilt) + (isForward ? 0.25 : -0.25)) * 4) / 4));
    }
  };

/** Where a key sends a blind that is there now. `undefined` for a key that does not pull it. */
const levelAfter = (key: string, now: number): number | undefined => {
  switch (key) {
    case "ArrowUp":
      return Math.round(now * 10 + 1) / 10;
    case "ArrowDown":
      return Math.round(now * 10 - 1) / 10;
    case "PageUp":
      return now + 0.25;
    case "PageDown":
      return now - 0.25;
    case "Home":
      return 0;
    case "End":
      return 1;
    default:
      return undefined;
  }
};
