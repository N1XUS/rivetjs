// Ported from HeroUI v3.2.6 packages/react/src/components/avatar-group/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { AvatarGroupCountProps, AvatarGroupRootDivProps } from "./avatar-group.tsx";
import { AvatarGroupCount, AvatarGroupRoot } from "./avatar-group.tsx";

/** A row of avatars that lie on each other a little, with a count for those that do not fit. */
export const AvatarGroup = Object.assign(AvatarGroupRoot, {
  Root: AvatarGroupRoot,
  Count: AvatarGroupCount,
});

/** The props of all parts by name, such as `AvatarGroup["CountProps"]`. */
export type AvatarGroup = {
  Props: AvatarGroupRootDivProps;
  RootProps: AvatarGroupRootDivProps;
  CountProps: AvatarGroupCountProps;
};

export { AvatarGroupRoot, AvatarGroupCount };

export type {
  AvatarGroupRootProps,
  AvatarGroupRootProps as AvatarGroupProps,
  AvatarGroupCountProps,
} from "./avatar-group.tsx";

export { AvatarGroupContext, AVATAR_GROUP_CHILD } from "./avatar-group.tsx";

export { avatarGroupVariants } from "../../../styles/src/components/avatar-group/index.ts";

export type { AvatarGroupVariants } from "../../../styles/src/components/avatar-group/index.ts";
