import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { Role } from "./context.ts";

/** What the function child of `CurrencySwap.Side` gets. A side keeps its currency and changes its role. */
export interface CurrencySideState {
  /** Whether this side is paid or received now. */
  role: () => Role;
  /** ISO 4217 code of the currency on this side. */
  currency: () => string;
  /** The amount in the smallest unit of the currency. */
  amount: () => number;
  /** The amount as it is written, without a sign. */
  text: () => string;
  /** Sets the amount of this side, and the other follows. */
  setAmount: (amount: number) => void;
  /** Puts another currency on this side. */
  pick: (currency: string) => void;
  /** Our label, currency and amount, to draw beside yours. */
  defaultChildren: () => Content;
}

/** What a side shares with the pieces on it. */
export interface SideContextValue {
  /** What the side is and has, and how to change it. */
  state: Omit<CurrencySideState, "defaultChildren">;
  /** Takes the way to change a picture of the app, for the moment when the coin stands on its edge. */
  onFace: (change: (currency: string) => void) => void;
}

export const SideContext = createContext<SideContextValue | null>(null);

/** Gives a piece its side, and names the piece when it stands outside of one. */
export const useSide = (part: string): SideContextValue => {
  const side = useContext(SideContext);
  if (!side) throw new Error(`${part} outside CurrencySwap.Side`);
  return side;
};

/** Changes the picture of the app on a coin, by the element of its side. */
export const faces = /* @__PURE__ */ new WeakMap<Element, (currency: string) => void>();
