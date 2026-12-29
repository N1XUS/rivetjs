import { attachEnergyFlow } from "@rivetjs/cdk/energy-flow";
import type { EnergyFlowController, EnergyFlowOptions } from "@rivetjs/cdk/energy-flow";
import { untrack } from "@rivetjs/reactivity";

import type { DayRange } from "./range.ts";
import type { OwnProps } from "./root-props.ts";

/** What the cdk needs beside the props. */
interface BehaviorSource {
  /** The element of the root, once it is there. */
  root: () => HTMLElement | undefined;
  /** The day shown: start, now, end. */
  range: () => DayRange;
  /** Everything else the words depend on. */
  wording: () => readonly unknown[];
  /** Writes everything that is said about a moment. */
  words: EnergyFlowOptions["words"];
  /** Called with every picture the cdk paints. */
  onView: NonNullable<EnergyFlowOptions["onView"]>;
}

/** The cdk on the root. It is attached by the first press, key or change. */
export interface EnergyBehavior {
  /** Attaches it, unless that has been done. */
  attach: () => EnergyFlowController | undefined;
  /** Hands on what the app has changed. */
  update: () => void;
  /** Lets go of the root, if it was ever attached. */
  destroy: () => void;
}

/** Joins the cdk with the props of the app. */
export function createBehavior(props: OwnProps, source: BehaviorSource): EnergyBehavior {
  const { onView, range, root, wording, words } = source;
  let flow: EnergyFlowController | undefined;
  const start = untrack(() => props.at);

  /** Attaches the cdk, unless that has been done. */
  const attach = (): EnergyFlowController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (flow ??= attachEnergyFlow(element, {
        at: start,
        get moments() {
          return untrack(() => props.moments);
        },
        get from() {
          return untrack(range).from;
        },
        get to() {
          return untrack(range).to;
        },
        get now() {
          return untrack(() => props.now);
        },
        get isOffGrid() {
          return untrack(() => props.isOffGrid);
        },
        words: (moment, flows, at) => untrack(() => words(moment, flows, at)),
        onScrub: (at) => props.onScrub?.(at),
        onView,
      }));
    });
  /** Everything a picture is made from but `at`. */
  const frame = (): unknown[] => {
    const { from, now, to } = range();
    return [props.moments, now, from, to, props.isOffGrid, props.describe, ...wording()];
  };
  let shown = untrack(frame);
  let shownAt = start;

  return {
    attach,
    update() {
      const next = frame();
      const { at } = props;
      // First: new data is painted at once, and what `onScrub` says then is not what `at` still holds.
      if (at !== shownAt) attach()?.look(at ?? null);
      if (next.some((value, i) => value !== shown[i])) attach()?.refresh();
      shown = next;
      shownAt = at;
    },
    destroy: () => flow?.destroy(),
  } satisfies EnergyBehavior;
}
