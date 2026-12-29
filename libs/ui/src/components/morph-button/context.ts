import type { MorphButtonStatus } from "@rivetjs/cdk/morph-button";
import { createContext, useContext } from "@rivetjs/reactivity";

/** What `useMorphButton()`, `card` and `renderError` get. */
export interface MorphButtonState {
  /** What the button shows right now. Tracked, so it can stand in markup. */
  status: () => MorphButtonStatus;
  /** What `progress` says, `0` to `100`. `undefined`: nobody knows. */
  progress: () => number | undefined;
  /** The words of `error` for the last failure. Empty before the first one. */
  error: () => string;
  /** As a press on the button, also from the card: calls `onPress`. Does nothing while it waits or while the button is disabled. */
  press: () => void;
  /** Brings the button back. An answer that is still on its way is ignored then. */
  close: () => void;
}

export const MorphButtonContext = createContext<MorphButtonState | undefined>(undefined);

/** Gives a part the button around it, and names the part when there is none. */
export const useButtonAround = (part: string): MorphButtonState => {
  const button = useContext(MorphButtonContext);
  if (!button) throw new Error(`${part} outside MorphButton`);
  return button;
};

/** The button around: what it shows, and the way to press it again or to bring it back. For anything in the card, the label or the icon. */
export const useMorphButton = (): MorphButtonState => useButtonAround("useMorphButton");
