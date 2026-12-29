import { attachRadialDial } from "@rivetjs/cdk/radial-dial";
import type { RadialDialController } from "@rivetjs/cdk/radial-dial";
import { untrack } from "@rivetjs/reactivity";

import type { DialScale } from "./dial-scale.ts";
import type { OwnProps } from "./root-props.ts";

/** What the behaviour of a dial needs from its root. */
interface BehaviorSource {
  /** The element of the dial, once it is on the page. */
  root: () => HTMLElement | undefined;
  /** The props of the root, read at the moment they are needed. */
  props: OwnProps;
  /** The scale and how its values are written. */
  scale: DialScale;
  /** The value of now, wherever it lives. */
  value: () => number;
  /** Takes over a step the pointer has passed. */
  onChange: (next: number) => void;
  /** Hears that a finger took the dial or let it go. */
  onHold: (isHeld: boolean) => void;
}

/** The cdk on a dial, attached with the first touch or change. */
export interface DialBehavior {
  /** Gives the controller, and attaches it the first time. */
  attach: () => RadialDialController | undefined;
  /** Lets go of the dial, if it was ever attached. */
  destroy: () => void;
}

/** Joins the dial on the page with its props. Everything is read late, so a live prop counts at once. */
export function createDialBehavior(source: BehaviorSource): DialBehavior {
  const { props, scale, value } = source;
  let dial: RadialDialController | undefined;

  /** Puts the behaviour on an element. */
  const attachTo = (element: HTMLElement): RadialDialController =>
    attachRadialDial(element, {
      get min() {
        return untrack(scale.range).min;
      },
      get max() {
        return untrack(scale.range).max;
      },
      get step() {
        return untrack(scale.range).step;
      },
      get isDisabled() {
        return untrack(() => props.isDisabled);
      },
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      formatValue: (at) => untrack(() => scale.text(at)),
      valueText: (at) => untrack(() => scale.spoken(at)),
      onChange: source.onChange,
      onHold: source.onHold,
      onChangeEnd(next) {
        props.onChangeEnd?.(next);
        // Whoever holds the value may have refused it.
        dial?.show(untrack(value));
      },
    });

  return {
    attach: () =>
      untrack(() => {
        const element = source.root();
        return element ? (dial ??= attachTo(element)) : undefined;
      }),
    destroy: () => dial?.destroy(),
  } satisfies DialBehavior;
}
