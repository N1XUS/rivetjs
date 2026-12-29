/** The options of `focus()`, with one TypeScript does not know yet. */
interface QuietFocus extends FocusOptions {
  /** `false`: the browser draws no focus ring. */
  focusVisible?: boolean;
}

/** Remembers where the focus came from, and moves it without a ring after a finger. */
export interface FocusReturn {
  /** A keyboard opened the layer, or has been used in it: focus may show its ring. */
  isKeyboard: boolean;
  /** Notes who gets the focus back: `opener`, or what has it inside of the trigger, or the trigger. */
  remember: (opener: HTMLElement | undefined, layer: HTMLElement | undefined) => void;
  /** Focuses an element. After a finger no focus ring appears. */
  moveTo: (element: HTMLElement | undefined) => void;
  /** Gives the focus back, unless the person has moved it out of the layer. */
  giveBack: (layer: HTMLElement) => void;
  /** Whether the one who opened has the focus now. */
  isBack: () => boolean;
}

/** Keeps track of the focus from the opening of a layer until it has closed. */
export function createFocusReturn(trigger: HTMLElement): FocusReturn {
  const page = trigger.ownerDocument;
  let opener = trigger;

  const self: FocusReturn = {
    isKeyboard: false,
    remember(given, layer) {
      const active = page.activeElement;
      if (given) opener = given;
      // While it closes the focus is back already, or still in the layer.
      else if (!layer?.contains(active)) {
        opener = active instanceof HTMLElement && trigger.contains(active) ? active : trigger;
      }
    },
    moveTo(element) {
      const how: QuietFocus = { preventScroll: true };
      if (!self.isKeyboard) how.focusVisible = false;
      element?.focus(how);
    },
    giveBack(layer) {
      const active = page.activeElement;
      if (layer.contains(active) || active === page.body) self.moveTo(opener.isConnected ? opener : trigger);
    },
    isBack: () => page.activeElement === opener,
  };
  return self;
}
