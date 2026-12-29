import { ActionBarContent, ActionBarPrefix, ActionBarRoot, ActionBarSuffix } from "./action-bar.tsx";
import type {
  ActionBarContentProps,
  ActionBarPrefixProps,
  ActionBarRootProps,
  ActionBarSuffixProps,
} from "./action-bar.tsx";

/** A floating toolbar at the bottom of the window with the actions for a selection. */
export const ActionBar = Object.assign(ActionBarRoot, {
  Root: ActionBarRoot,
  Prefix: ActionBarPrefix,
  Content: ActionBarContent,
  Suffix: ActionBarSuffix,
});

/** The props of all parts by name, such as `ActionBar["PrefixProps"]`. */
export type ActionBar = {
  Props: ActionBarRootProps;
  RootProps: ActionBarRootProps;
  PrefixProps: ActionBarPrefixProps;
  ContentProps: ActionBarContentProps;
  SuffixProps: ActionBarSuffixProps;
};

export {
  ActionBarRoot,
  ActionBarPrefix,
  ActionBarContent,
  ActionBarSuffix,
  ActionBarContext,
} from "./action-bar.tsx";
export type {
  ActionBarRootProps,
  ActionBarRootProps as ActionBarProps,
  ActionBarPrefixProps,
  ActionBarContentProps,
  ActionBarSuffixProps,
  ActionBarPartDivProps,
  ActionBarOrientation,
} from "./action-bar.tsx";

export { actionBarVariants } from "../../../styles/src/components/action-bar/index.ts";

export type { ActionBarVariants } from "../../../styles/src/components/action-bar/index.ts";
