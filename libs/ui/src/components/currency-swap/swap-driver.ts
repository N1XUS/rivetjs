import { attachCurrencySwap } from "@rivetjs/cdk/currency-swap";
import type { CurrencySwapController, CurrencySwapOptions } from "@rivetjs/cdk/currency-swap";
import { ownPart } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";

/** Attaches the behaviour to the root when it is needed, and lets go of it at the end. */
export interface SwapDriver {
  /** The behaviour, attached at its first use. An app that has drawn other sides gets a new one. */
  controller: () => CurrencySwapController | undefined;
  /** Does something with the behaviour, without tying the effect that asks for it to our props. */
  drive: (action: (controller: CurrencySwapController) => void) => void;
  /** Takes hold of new sides once they are on the page. */
  reconnect: () => void;
  /** Ends all motion, because the component is gone. */
  end: () => void;
}

/** Creates the driver. `root` gives the element of the component as soon as there is one. */
export function createSwapDriver(
  root: () => HTMLElement | undefined,
  options: CurrencySwapOptions,
): SwapDriver {
  let attached: CurrencySwapController | undefined;
  let heldSides: Element | null = null;

  const driver: SwapDriver = {
    controller() {
      const element = root();
      if (!element) return undefined;
      const sides = ownPart(element, "[data-currency-swap]", "[data-currency-sides]");
      if (sides !== heldSides) driver.end();
      heldSides = sides;
      return (attached ??= attachCurrencySwap(element, options));
    },
    drive(action) {
      untrack(() => {
        const controller = driver.controller();
        if (controller) action(controller);
      });
    },
    reconnect() {
      // Before the first touch nothing holds the old ones, and after the end nothing should.
      if (attached) queueMicrotask(() => void (attached && driver.controller()));
    },
    end() {
      attached?.destroy();
      attached = undefined;
    },
  };
  return driver;
}
