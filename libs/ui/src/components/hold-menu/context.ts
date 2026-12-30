import type { HoldController } from "@rivetjs/cdk/hold-menu";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

/** What `useHoldMenu()` and `useHoldFan()` give, and what a `render` function gets. */
export interface HoldState {
  /** Whether the actions are open now. Tracked, so a part of yours follows it. */
  isOpen: () => boolean;
  /** Opens with the focus on the first action. It goes back to where it was. */
  open: () => void;
  /** Closes without an action and gives the focus back. */
  close: () => void;
}

/** The class of one part, as `tv` hands it out. */
export type SlotClass = (args?: { class?: string }) => string;

/** What the root shares with its parts, more than an app gets. */
export interface HoldContextValue {
  /** Id of the trigger when the app gives none: the menu takes its name from there. */
  id: string;
  /** The element that can be held, `null` before it is on the page. */
  trigger: Signal<HTMLElement | null>;
  /** The behaviour, attached when somebody asks for it first. */
  hold: () => HoldController | undefined;
  /** The part of this that an app gets. */
  state: HoldState;
  /** Whether people are kept from opening the actions. */
  isDisabled: () => boolean | undefined;
  /** The layer is on the page: from shortly after the finger landed until everything is back in its place. */
  isRendered: Signal<boolean>;
}

export const HoldContext = createContext<HoldContextValue | undefined>(undefined);

/** Gives a part what the root shares. `part` names it in the error when there is no root: `HoldMenu.Item`. */
export const holdOf = (part: string): HoldContextValue => {
  const context = useContext(HoldContext);
  if (!context) throw new Error(`${part} outside ${part.split(".")[0]!.replace("use", "")}`);
  return context;
};
