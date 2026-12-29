// Ported from HeroUI v3.2.6 packages/react/src/components/drawer/drawer.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import { drawerVariants } from "../../../styles/src/components/drawer/index.ts";
import type { DrawerVariants } from "../../../styles/src/components/drawer/index.ts";
import type { DrawerPlacement } from "./drag.ts";

/** What root, backdrop and container share with the parts inside. Empty for parts that stand outside of a `Drawer`. */
export interface DrawerContextValue {
  /** Set inside of a `Drawer`: parts outside of one take only the classes of the app. */
  inDrawer?: boolean;
  /** The side the drawer comes from, `undefined` until root or container say one. */
  placement?: DrawerPlacement;
  /** Whether a press outside or a drag closes the drawer. */
  isDismissable?: boolean;
}

/** Connects root, backdrop and container with the parts inside. */
export const DrawerContext = createContext<DrawerContextValue>({});

/** The functions that give the class of each part. */
type DrawerSlots = ReturnType<typeof drawerVariants>;

/** The choices that change a class. */
type DrawerLook = Pick<DrawerVariants, "placement" | "variant">;

const SLOTS = new Map<string, DrawerSlots>();

/** The classes for a look, worked out once. */
export const slotsFor = (look: DrawerLook): DrawerSlots => {
  const key = `${look.placement}|${look.variant}`;
  let slots = SLOTS.get(key);
  if (!slots) SLOTS.set(key, (slots = drawerVariants(look)));
  return slots;
};

/** The classes for a part, `undefined` outside of a `Drawer`. */
export const slotsOf = (context: DrawerContextValue): DrawerSlots | undefined =>
  context.inDrawer ? slotsFor({ placement: context.placement }) : undefined;
