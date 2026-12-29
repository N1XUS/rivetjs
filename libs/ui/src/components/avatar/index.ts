// Ported from HeroUI v3.2.6 packages/react/src/components/avatar/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { AVATAR_GROUP_CHILD } from "../avatar-group/avatar-group-context.ts";
import { AvatarFallback, AvatarImage, AvatarRoot } from "./avatar.tsx";
import type { AvatarFallbackProps, AvatarImageProps, AvatarRootProps } from "./avatar.tsx";

/** The picture of a person, with initials or an icon while there is none. */
export const Avatar = Object.assign(AvatarRoot, {
  Root: AvatarRoot,
  Image: AvatarImage,
  Fallback: AvatarFallback,
});

/** The props of all parts by name, such as `Avatar["ImageProps"]`. */
export type Avatar = {
  Props: AvatarRootProps;
  RootProps: AvatarRootProps;
  ImageProps: AvatarImageProps;
  FallbackProps: AvatarFallbackProps;
};

export { AvatarRoot, AvatarImage, AvatarFallback };

export type {
  AvatarRootProps,
  AvatarRootProps as AvatarProps,
  AvatarImageProps,
  AvatarFallbackProps,
} from "./avatar.tsx";

export { AVATAR_GROUP_CHILD };

export { AVATAR_PALETTE, nameColors } from "./name-colors.ts";
export type { AvatarPalette, NameColors } from "./name-colors.ts";

export { avatarVariants } from "../../../styles/src/components/avatar/index.ts";

export type { AvatarVariants } from "../../../styles/src/components/avatar/index.ts";
