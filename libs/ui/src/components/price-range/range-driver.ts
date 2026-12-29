import { ownPart } from "@rivetjs/cdk/gestures";
import { attachPriceRange } from "@rivetjs/cdk/price-range";
import type { PriceRangeController, PriceRangeOptions } from "@rivetjs/cdk/price-range";
import { untrack } from "@rivetjs/reactivity";

/** Attaches the behaviour to the root when it is needed, and lets go of it at the end. */
export interface RangeDriver {
  /** The behaviour if it is attached already. Asking does not attach it. */
  attached: () => PriceRangeController | undefined;
  /** The behaviour, attached at its first use. An app that has drawn another graph gets a new one. */
  controller: () => PriceRangeController | undefined;
  /** Does something with the behaviour, without tying the effect that asks for it to our props. */
  drive: (action: (controller: PriceRangeController) => void) => void;
  /** Takes hold of a new graph once it is on the page. */
  reconnect: () => void;
  /** Ends all motion, because the component is gone. */
  end: () => void;
}

/** Creates the driver. `root` gives the element of the component as soon as there is one. */
export function createRangeDriver(
  root: () => HTMLElement | undefined,
  options: PriceRangeOptions,
): RangeDriver {
  let attached: PriceRangeController | undefined;
  let heldGraph: Element | null = null;

  const driver: RangeDriver = {
    attached: () => attached,
    controller() {
      const element = root();
      if (!element) return undefined;
      const graph = ownPart(element, "[data-price-range]", "[data-price-graph]");
      if (graph !== heldGraph) driver.end();
      heldGraph = graph;
      return (attached ??= attachPriceRange(element, options));
    },
    drive(action) {
      untrack(() => {
        const controller = driver.controller();
        if (controller) action(controller);
      });
    },
    reconnect() {
      // Before the first touch nothing holds the old one, and after the end nothing should.
      if (attached) queueMicrotask(() => void (attached && driver.controller()));
    },
    end() {
      attached?.destroy();
      attached = undefined;
    },
  };
  return driver;
}
