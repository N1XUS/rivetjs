// Ported from HeroUI v3.2.6 packages/react/src/components/pagination/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  PaginationLink,
  PaginationNext,
  PaginationNextIcon,
  PaginationPrevious,
  PaginationPreviousIcon,
} from "./links.tsx";
import { PaginationContent, PaginationEllipsis, PaginationItem, PaginationSummary } from "./parts.tsx";
import type {
  PaginationContentUlProps,
  PaginationEllipsisSpanProps,
  PaginationItemLiProps,
  PaginationLinkProps,
  PaginationNextIconSpanProps,
  PaginationNextProps,
  PaginationPreviousIconSpanProps,
  PaginationPreviousProps,
  PaginationRootNavProps,
  PaginationSummaryDivProps,
} from "./props.ts";
import { PaginationRoot } from "./root.tsx";

/** The way through many pages: numbers with gaps between them, Previous and Next. */
export const Pagination = Object.assign(PaginationRoot, {
  Content: PaginationContent,
  Ellipsis: PaginationEllipsis,
  Item: PaginationItem,
  Link: PaginationLink,
  Next: PaginationNext,
  NextIcon: PaginationNextIcon,
  Previous: PaginationPrevious,
  PreviousIcon: PaginationPreviousIcon,
  Root: PaginationRoot,
  Summary: PaginationSummary,
});

/** The props of all parts by name, such as `Pagination["LinkProps"]`. */
export type Pagination = {
  ContentProps: PaginationContentUlProps;
  EllipsisProps: PaginationEllipsisSpanProps;
  ItemProps: PaginationItemLiProps;
  LinkProps: PaginationLinkProps;
  NextIconProps: PaginationNextIconSpanProps;
  NextProps: PaginationNextProps;
  PreviousIconProps: PaginationPreviousIconSpanProps;
  PreviousProps: PaginationPreviousProps;
  Props: PaginationRootNavProps;
  RootProps: PaginationRootNavProps;
  SummaryProps: PaginationSummaryDivProps;
};

export { paginationRange } from "./places.ts";
export type { PaginationRangeItem } from "./places.ts";

export {
  PaginationRoot,
  PaginationSummary,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationPreviousIcon,
  PaginationNext,
  PaginationNextIcon,
  PaginationEllipsis,
};

export type {
  PaginationRootProps,
  PaginationRootProps as PaginationProps,
  PaginationSummaryProps,
  PaginationContentProps,
  PaginationItemProps,
  PaginationLinkProps,
  PaginationPreviousProps,
  PaginationPreviousIconProps,
  PaginationNextProps,
  PaginationNextIconProps,
  PaginationEllipsisProps,
} from "./props.ts";

export { paginationVariants } from "../../../styles/src/components/pagination/index.ts";

export type { PaginationVariants } from "../../../styles/src/components/pagination/index.ts";
