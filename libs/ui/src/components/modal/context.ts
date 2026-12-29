// Ported from HeroUI v3.2.6 packages/react/src/components/modal/modal.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import { modalVariants } from "../../../styles/src/components/modal/index.ts";
import type { ModalVariants } from "../../../styles/src/components/modal/index.ts";

/** Where the dialog stands in the window. `auto`: at the bottom on phones, in the middle on wider screens. */
export type ModalPlacement = "auto" | "top" | "center" | "bottom";

/** What root and container share with the parts inside. Empty for parts that stand outside of a `Modal`. */
export interface ModalContextValue {
  /** Set inside of a `Modal`: parts outside of one take only the classes of the app. */
  inModal?: boolean;
  /** Whether the body scrolls inside the dialog, or the dialog as a whole. */
  scroll?: ModalVariants["scroll"];
  /** The size of the dialog, from a small one to the whole window. */
  size?: ModalVariants["size"];
  /** Where the dialog stands in the window. */
  placement?: ModalPlacement;
}

/** Connects root and container with the parts inside. */
export const ModalContext = createContext<ModalContextValue>({});

/** The functions that give the class of each part. */
type ModalSlots = ReturnType<typeof modalVariants>;

/** The choices that change a class. */
type ModalLook = Pick<ModalVariants, "scroll" | "size" | "variant">;

const SLOTS = new Map<string, ModalSlots>();

/** The classes for a look, worked out once. */
export const slotsFor = (look: ModalLook): ModalSlots => {
  const key = `${look.scroll}|${look.size}|${look.variant}`;
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = modalVariants(look)));
  return slots;
};

/** The classes for a part, `undefined` outside of a `Modal`. */
export const slotsOf = (context: ModalContextValue): ModalSlots | undefined =>
  context.inModal ? slotsFor({ scroll: context.scroll, size: context.size }) : undefined;
