import { attachRateHold } from "@rivetjs/cdk/currency-swap";
import type { RateHoldController, RateHoldOptions, RateHoldState } from "@rivetjs/cdk/currency-swap";
import { signal, untrack } from "@rivetjs/reactivity";

/** The props that decide how long a rate is held. */
export interface HoldProps {
  /** Seconds a rate is held. The ring counts them down, and `onExpire` gets a new rate. */
  holdFor?: number;
  /** Gets a new rate when the time is over. The count starts again when the promise is done. */
  onExpire?: () => unknown;
  /** Called with `"loading"` while `onExpire` runs, and with `"failed"` when it was rejected. */
  onHoldChange?: (state: RateHoldState) => void;
}

/** What an app can read and do while a rate is held. */
export interface CurrencyHoldControls {
  /** Whether the rate is held, loading or failed. */
  state: () => RateHoldState;
  /** Seconds until the rate is over. */
  left: () => number;
  /** Asks for a new rate now, also after a failure. */
  renew: () => void;
}

/** The held rate, with what the ring needs to start and end it. */
export interface RateHold extends CurrencyHoldControls {
  /** Starts the countdown on the ring, once. */
  attach: (element: HTMLElement, ring: SVGCircleElement | undefined) => void;
  /** Ends the countdown, because the ring is gone. */
  end: () => void;
}

/** Creates the countdown of a rate. `onRenewed` runs when there is a new one. */
export function createRateHold(props: HoldProps, onRenewed: () => void): RateHold {
  const state = signal<RateHoldState>("held");
  const left = signal(untrack(() => props.holdFor) ?? 0);
  let attached: RateHoldController | undefined;

  /** Stores a new state and tells the app and the rate about it. */
  const onStateChange = (next: RateHoldState): void => {
    state.set(next);
    props.onHoldChange?.(next);
    if (next === "held") onRenewed();
  };
  const hold: RateHold = {
    state,
    left,
    renew: () => attached?.renew(),
    attach(element, ring) {
      const seconds = untrack(() => props.holdFor);
      if (!seconds || attached) return;
      const options: RateHoldOptions = {
        seconds,
        onExpire: () => props.onExpire?.(),
        onTick: (seconds) => left.set(seconds),
        onStateChange,
      };
      attached = attachRateHold(element, options, ring);
    },
    end() {
      attached?.destroy();
      attached = undefined;
    },
  };
  return hold;
}
