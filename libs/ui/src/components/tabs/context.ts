// Ported from HeroUI v3.2.6 packages/react/src/components/tabs/tabs.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { tabsVariants } from "../../../styles/src/components/tabs/index.ts";
import type { TabsVariants } from "../../../styles/src/components/tabs/index.ts";
import type { DOMRenderFunction } from "../../utils/dom.tsx";

/** Which way the tabs stand: side by side, or one below the other. */
export type Orientation = "horizontal" | "vertical";

/** What the root shares with its parts. Empty for parts that stand outside of `Tabs`. */
export interface TabsContextValue {
  /** Which way the tabs stand. It cannot change later. */
  orientation?: Orientation;
  /** Where the words stand in tabs that are wider than them. */
  align?: TabsVariants["align"];
  /** The look: a pill in a track, or a line below the words. */
  variant?: TabsVariants["variant"];
  /** Set inside of `Tabs`: parts outside of one take only the classes of the app. */
  inTabs?: boolean;
  /** `false` when no tab brings a mark of its own. */
  indicator?: boolean;
}

/** Connects the root with its parts. */
export const TabsContext = createContext<TabsContextValue>({});

/** The functions that give the class of each part. */
type TabsSlots = ReturnType<typeof tabsVariants>;

const SLOTS: Record<string, TabsSlots> = {};

/** The classes for a look, worked out once. */
export const slotsFor = (align: TabsVariants["align"], variant: TabsVariants["variant"]): TabsSlots =>
  (SLOTS[`${align}|${variant}`] ??= tabsVariants({ align, variant }));

/** The classes for a part, `undefined` outside of `Tabs`. */
export const slotsOf = (context: TabsContextValue): TabsSlots | undefined =>
  context.inTabs ? slotsFor(context.align, context.variant) : undefined;

/** What `Tabs.ListContainer` hands to the list inside it, which draws the box. */
export type ListBoxProps = {
  /** Added to the classes of the box, and wins over them. */
  class?: string;
  /** Draws the box as another element. */
  render?: DOMRenderFunction<"div", undefined>;
} & Record<string, unknown>;

/** Connects `Tabs.ListContainer` with the list inside it. */
export const ListBoxContext = createContext<ListBoxProps | null>(null);

/** Tells a tab that a mark of the app stands inside it, so that it does not add ours. */
export interface OwnMark {
  /** Set by a mark that is made together with the words of the tab. */
  explicit: boolean;
  /** Hides our mark when one of the app comes later. `null` until ours is made. */
  late: Signal<boolean> | null;
}

/** Connects a tab with the marks inside it. */
export const OwnMarkContext = createContext<OwnMark | null>(null);
