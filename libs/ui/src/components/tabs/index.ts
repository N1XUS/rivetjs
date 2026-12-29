// Ported from HeroUI v3.2.6 packages/react/src/components/tabs/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TabList, TabListContainer } from "./list.tsx";
import { TabPanel, TabSeparator } from "./panel.tsx";
import type {
  TabIndicatorProps,
  TabListContainerDivProps,
  TabListProps,
  TabPanelProps,
  TabProps,
  TabSeparatorSpanProps,
  TabsRootProps,
} from "./props.ts";
import { TabsRoot } from "./root.tsx";
import { Tab, TabIndicator } from "./tab.tsx";

/** Several contents in one place, with a strip of tabs to choose from. */
export const Tabs = Object.assign(TabsRoot, {
  Root: TabsRoot,
  ListContainer: TabListContainer,
  List: TabList,
  Tab,
  Indicator: TabIndicator,
  Separator: TabSeparator,
  Panel: TabPanel,
});

/** The props of all parts by name, such as `Tabs["TabProps"]`. */
export type Tabs = {
  Props: TabsRootProps;
  RootProps: TabsRootProps;
  /** Props of the box, which stands here without "Props" in its name. */
  ListContainer: TabListContainerDivProps;
  ListProps: TabListProps;
  TabProps: TabProps;
  IndicatorProps: TabIndicatorProps;
  SeparatorProps: TabSeparatorSpanProps;
  PanelProps: TabPanelProps;
};

export { TabsRoot, TabListContainer, TabList, Tab, TabIndicator, TabSeparator, TabPanel };

export type {
  TabsRootProps,
  TabsRootProps as TabsProps,
  TabListContainerProps,
  TabListProps,
  TabProps,
  TabIndicatorProps,
  TabSeparatorProps,
  TabPanelProps,
} from "./props.ts";

export { tabsVariants } from "../../../styles/src/components/tabs/index.ts";

export type { TabsVariants } from "../../../styles/src/components/tabs/index.ts";
