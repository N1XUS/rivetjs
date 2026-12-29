// Ported from HeroUI v3.2.6 packages/react/src/components/avatar-group/avatar-group-context.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import type { AvatarVariants } from "../../../styles/src/components/avatar/index.ts";
import type { AvatarGroupVariants } from "../../../styles/src/components/avatar-group/index.ts";

/** What a group shares with its avatars and its count. Empty for an avatar that stands alone. */
type AvatarGroupContextValue = {
  /** Size of the avatars that have none of their own. */
  size?: AvatarVariants["size"];
  /** Color of the avatars that have none of their own. */
  color?: AvatarVariants["color"];
  /** Look of the avatars that have none of their own. */
  variant?: AvatarVariants["variant"];
  /** Whether the avatars stand in a grid instead of on each other. */
  isGrid?: AvatarGroupVariants["isGrid"];
  /** How an avatar is set apart from the one below it. */
  overlap?: AvatarGroupVariants["overlap"];
  /** Takes an avatar into the group and gives it its id. The order of these calls is the order of the avatars. @internal */
  register?: () => number;
  /** Whether the avatar with this id is among the first `max`. Always so without `max`. @internal */
  isVisible?: (id: number) => boolean;
  /** Says that the app wrote a `Count` itself, so that the group adds none. @internal */
  registerCount?: () => void;
};

/** Connects the group with the avatars inside. */
const AvatarGroupContext = createContext<AvatarGroupContextValue>({});

/** Prop of an avatar: `false` keeps it out of the group around it. */
const AVATAR_GROUP_CHILD = "__avatar_group_child";

export { AvatarGroupContext, AVATAR_GROUP_CHILD };
export type { AvatarGroupContextValue };
