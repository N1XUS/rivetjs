import {
  CollapsibleHeaderRoot,
  CollapsibleHeaderCover,
  CollapsibleHeaderAvatar,
  CollapsibleHeaderTitle,
  CollapsibleHeaderSubtitle,
  CollapsibleHeaderSearch,
  CollapsibleHeaderActions,
} from "./collapsible-header.tsx";
import type {
  CollapsibleHeaderRootProps,
  CollapsibleHeaderCoverProps,
  CollapsibleHeaderAvatarProps,
  CollapsibleHeaderTitleProps,
  CollapsibleHeaderSubtitleProps,
  CollapsibleHeaderSearchProps,
  CollapsibleHeaderActionsProps,
} from "./collapsible-header.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const CollapsibleHeader = Object.assign(CollapsibleHeaderRoot, {
  Root: CollapsibleHeaderRoot,
  Cover: CollapsibleHeaderCover,
  Avatar: CollapsibleHeaderAvatar,
  Title: CollapsibleHeaderTitle,
  Subtitle: CollapsibleHeaderSubtitle,
  Search: CollapsibleHeaderSearch,
  Actions: CollapsibleHeaderActions,
});

export type CollapsibleHeader = {
  Props: CollapsibleHeaderRootProps;
  RootProps: CollapsibleHeaderRootProps;
  CoverProps: CollapsibleHeaderCoverProps;
  AvatarProps: CollapsibleHeaderAvatarProps;
  TitleProps: CollapsibleHeaderTitleProps;
  SubtitleProps: CollapsibleHeaderSubtitleProps;
  SearchProps: CollapsibleHeaderSearchProps;
  ActionsProps: CollapsibleHeaderActionsProps;
};

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export {
  CollapsibleHeaderRoot,
  CollapsibleHeaderCover,
  CollapsibleHeaderAvatar,
  CollapsibleHeaderTitle,
  CollapsibleHeaderSubtitle,
  CollapsibleHeaderSearch,
  CollapsibleHeaderActions,
} from "./collapsible-header.tsx";
export type {
  CollapsibleHeaderRootProps,
  CollapsibleHeaderCoverProps,
  CollapsibleHeaderAvatarProps,
  CollapsibleHeaderTitleProps,
  CollapsibleHeaderSubtitleProps,
  CollapsibleHeaderSearchProps,
  CollapsibleHeaderActionsProps,
  CollapsibleHeaderRootProps as CollapsibleHeaderProps,
} from "./collapsible-header.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { collapsibleHeaderVariants } from "../../../styles/src/components/collapsible-header/index.ts";

export type { CollapsibleHeaderVariants } from "../../../styles/src/components/collapsible-header/index.ts";
