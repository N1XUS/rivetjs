// Ported from HeroUI v3.2.6 packages/react/src/components/empty-state/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  EmptyStateDescriptionProps,
  EmptyStateMediaProps,
  EmptyStatePartProps,
  EmptyStateRootDivProps,
  EmptyStateTitleProps,
} from "./empty-state.tsx";
import {
  EmptyStateContent,
  EmptyStateDescription,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateRoot,
  EmptyStateTitle,
} from "./empty-state.tsx";

/** What people see in place of an empty list, table or search. */
export const EmptyState = Object.assign(EmptyStateRoot, {
  Root: EmptyStateRoot,
  Header: EmptyStateHeader,
  Media: EmptyStateMedia,
  Title: EmptyStateTitle,
  Description: EmptyStateDescription,
  Content: EmptyStateContent,
});

/** The props of all parts by name, such as `EmptyState["MediaProps"]`. */
export type EmptyState = {
  Props: EmptyStateRootDivProps;
  RootProps: EmptyStateRootDivProps;
  PartProps: EmptyStatePartProps;
  MediaProps: EmptyStateMediaProps;
  TitleProps: EmptyStateTitleProps;
  DescriptionProps: EmptyStateDescriptionProps;
};

export {
  EmptyStateRoot,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
  EmptyStateDescription,
  EmptyStateContent,
};

export type {
  EmptyStateRootProps,
  EmptyStateRootProps as EmptyStateProps,
  EmptyStatePartProps,
  EmptyStateMediaProps,
  EmptyStateTitleProps,
  EmptyStateDescriptionProps,
} from "./empty-state.tsx";

export { emptyStateVariants } from "../../../styles/src/components/empty-state/index.ts";

export type { EmptyStateVariants } from "../../../styles/src/components/empty-state/index.ts";
