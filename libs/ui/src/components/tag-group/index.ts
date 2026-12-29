// Ported from HeroUI v3.2.6 packages/react/src/components/tag-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TagGroupContext, TagGroupList, TagGroupRoot } from "./tag-group.tsx";
import type { TagGroupListProps, TagGroupRootProps } from "./tag-group.tsx";

/** Several tags that can be selected and removed, with a label and a hint. */
export const TagGroup = Object.assign(TagGroupRoot, {
  Root: TagGroupRoot,
  List: TagGroupList,
});

/** The props of all parts by name, such as `TagGroup["ListProps"]`. */
export type TagGroup<T extends object = object> = {
  Props: TagGroupRootProps<T>;
  RootProps: TagGroupRootProps<T>;
  ListProps: TagGroupListProps<T>;
};

export { TagGroupRoot, TagGroupList, TagGroupContext };

export type {
  TagGroupRootProps,
  TagGroupRootProps as TagGroupProps,
  TagGroupListProps,
} from "./tag-group.tsx";

export { tagGroupVariants } from "../../../styles/src/components/tag-group/index.ts";

export type { TagGroupVariants } from "../../../styles/src/components/tag-group/index.ts";
