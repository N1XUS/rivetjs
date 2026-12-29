// Ported from HeroUI v3.2.6 packages/react/src/components/tabs/tabs.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { SelectionIndicatorProps } from "@rivetjs/cdk/selection-indicator";
import type {
  TabListProps as CdkTabListProps,
  TabListRenderProps,
  TabPanelProps as CdkTabPanelProps,
  TabPanelRenderProps,
  TabProps as CdkTabProps,
  TabRenderProps,
  TabsProps as CdkTabsProps,
} from "@rivetjs/cdk/tabs";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { TabsVariants } from "../../../styles/src/components/tabs/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";

/** The names of all HTML and SVG elements, one of which a part can be drawn as. */
type Tag = keyof JSX.IntrinsicElements;

/** Props of the whole: which tab is chosen, how it looks and how it moves. */
export interface TabsRootProps extends Omit<CdkTabsProps, "items" | "tab" | "panel">, TabsVariants {
  /** `false` when no tab shall bring a mark of its own. @default true */
  indicator?: boolean;
  /**
   * The mark glides to the chosen tab, the content comes from its side, and the mark can be pulled. `false`: everything changes at
   * once.
   *
   * @default true
   */
  isAnimated?: boolean;
  /**
   * On touch screens a finger pulls the content to the next tab. Not for vertical tabs, tabs that are links, and not when the finger
   * starts on something that goes sideways itself.
   *
   * @default true
   */
  isSwipeable?: boolean;
}

/** Props of the box around the strip of tabs. */
export interface TabListContainerProps<E extends Tag = "div"> extends DOMRenderProps<E, undefined> {
  /** The `Tabs.List`, which draws the box around itself. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the box as a `div`, which it is unless you say otherwise. */
export type TabListContainerDivProps = TabListContainerProps &
  Omit<JSX.IntrinsicElements["div"], keyof TabListContainerProps>;

/** Props of the list that holds the tabs. */
export interface TabListProps<T = object> extends CdkTabListProps<T> {
  /** Added to our classes, and wins over them. A function gets the state of the list. */
  class?: string | ((state: TabListRenderProps) => string);
  /** `false` leaves out the box that scrolls a long strip and has a button at each end. It cannot change later. @default true */
  container?: boolean;
}

/** Props of one tab, which is a link when it has a `href`. */
export interface TabProps extends CdkTabProps {
  /** Added to our classes, and wins over them. A function gets the state of the tab. */
  class?: string | ((state: TabRenderProps) => string);
  /** `false` when this tab shall not bring a mark of its own. It cannot change later. @default what the root says */
  indicator?: boolean;
}

/** Props of a mark that you place yourself, inside a tab. */
export interface TabIndicatorProps extends SelectionIndicatorProps {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the content that belongs to one tab. */
export interface TabPanelProps extends CdkTabPanelProps {
  /** Added to our classes, and wins over them. A function gets the state of the panel. */
  class?: string | ((state: TabPanelRenderProps) => string);
}

/** Props of the thin line between two tabs. */
export interface TabSeparatorProps<E extends Tag = "span"> extends DOMRenderProps<E, undefined> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the line as a `span`, which it is unless you say otherwise. */
export type TabSeparatorSpanProps = TabSeparatorProps &
  Omit<JSX.IntrinsicElements["span"], keyof TabSeparatorProps>;
