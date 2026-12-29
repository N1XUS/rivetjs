// Ported from HeroUI v3.2.6 packages/react/src/components/tag/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TagRemoveButton, TagRoot } from "./tag.tsx";
import type { TagRemoveButtonProps, TagRootProps } from "./tag.tsx";

/** One word in a `TagGroup` that can be selected or removed. */
export const Tag = Object.assign(TagRoot, {
  Root: TagRoot,
  RemoveButton: TagRemoveButton,
});

/** The props of all parts by name, such as `Tag["RemoveButtonProps"]`. */
export type Tag = {
  Props: TagRootProps;
  RootProps: TagRootProps;
  RemoveButtonProps: TagRemoveButtonProps;
};

export { TagRoot, TagRemoveButton };

export type { TagRootProps, TagRemoveButtonProps } from "./tag.tsx";

export { tagVariants } from "../../../styles/src/components/tag/index.ts";

export type { TagVariants } from "../../../styles/src/components/tag/index.ts";
