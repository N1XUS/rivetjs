// What Tabs and the module that moves them (`motion.ts`) say to each other. Types only: Tabs without `motion` load nothing.
import type { Signal } from "@rivetjs/reactivity";
import type { TabListState } from "../state/tabs.ts";
import type { Key } from "../_adapters/collection.ts";

export interface MovingTabs {
  readonly state: TabListState;
  /** The element of `Tabs`. */
  readonly root: () => HTMLElement | null | undefined;
  /** The panel of this tab is in the document too: a finger pulls it in, or it is still leaving. */
  readonly beside: Signal<Key | null>;
}

export interface TabsMotion {
  /** `Tabs` are in the document. */
  attach(root: HTMLElement): void;
  /** Right before the tabs change to another choice. */
  change(key: Key | null): void;
  /** A panel can be rendered. */
  panel(key: Key, element: () => HTMLElement | null | undefined): void;
  /** A press inside `Tabs`. */
  press(event: PointerEvent): void;
  destroy(): void;
}

/** `motion` of `Tabs`: `attachTabsMotion` from `@rivetjs/cdk/tabs/motion`, or a function that calls it with options. */
export type AttachTabsMotion = (tabs: MovingTabs) => TabsMotion;
