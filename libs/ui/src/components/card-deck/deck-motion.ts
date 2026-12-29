import { attachCardDeck } from "@rivetjs/cdk/card-deck";
import type { CardDeckController, CardDeckOptions } from "@rivetjs/cdk/card-deck";
import { controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { untrack } from "@rivetjs/reactivity";

import type { Pile } from "./pile.ts";
import type { CardDeckRootProps } from "./root.tsx";

/** The start and the end of the motion, see `createDeckMotion`. */
export type DeckMotion = ReturnType<typeof createDeckMotion>;

/** Starts `@rivetjs/cdk/card-deck` on the pile when it is needed, and keeps the state in step with thrown cards. */
export function createDeckMotion<T>(
  props: CardDeckRootProps<T>,
  { swiped, flying }: Pile<T>,
  root: () => HTMLElement | null | undefined,
) {
  let controller: CardDeckController | undefined;
  let stack: HTMLElement | undefined;

  /** Connects the motion to the props. Getters keep a live prop live. */
  const createOptions = (): CardDeckOptions => {
    const options: CardDeckOptions = {
      get isDisabled() {
        return untrack(() => props.isDisabled);
      },
      get isSilent() {
        return untrack(() => props.isSilent);
      },
      onProgress: props.onProgress && ((progress, key) => props.onProgress?.(progress, key)),
      onSwipe(key, direction) {
        flying.set(new Set(flying()).add(key));
        setControlledValue(swiped, [...controlledValue(swiped), { key, direction }]);
        props.onSwipe?.(key, direction);
      },
      onLeft(key) {
        const left = new Set(flying());
        left.delete(key);
        flying.set(left);
      },
    };
    return options;
  };

  return {
    /** Finds the pile when it is needed: with an own layout it may come later, or be another one. */
    attach: (): CardDeckController | undefined =>
      untrack(() => {
        const element = root()?.querySelector<HTMLElement>("[data-card-deck]") ?? undefined;
        if (element === stack) return controller;
        controller?.destroy();
        controller = undefined;
        // Cards that flew in the pile before will not say that they are out of sight.
        if (stack && flying().size) flying.set(new Set());
        stack = element;
        if (!element) return undefined;
        element.setAttribute("data-started", "");
        controller = attachCardDeck(element, createOptions());
        return controller;
      }),

    /** Ends the motion and removes its listeners. */
    destroy: (): void => controller?.destroy(),
  };
}
