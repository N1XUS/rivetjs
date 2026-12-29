// Ported from HeroUI v3.2.6 packages/react/src/components/avatar/avatar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider, Show } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { AvatarVariants } from "../../../styles/src/components/avatar/index.ts";
import { avatarVariants } from "../../../styles/src/components/avatar/index.ts";
import * as AvatarPrimitive from "../../vendor/radix-avatar/avatar-primitive.tsx";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

import { AVATAR_GROUP_CHILD, AvatarGroupContext } from "../avatar-group/avatar-group-context.ts";
import { initialsOf } from "./initials.ts";
import { nameColors, type AvatarPalette } from "./name-colors.ts";
import type { StyleProp } from "../../utils/part-props.ts";

/** What the avatar shares with picture and fallback. Empty for parts that stand outside of an `Avatar`. */
interface AvatarContext {
  /** The color of the letters while there is no picture. */
  color?: AvatarVariants["color"];
  /** How large the avatar is, which also sets the size of the letters. */
  size?: AvatarVariants["size"];
  /** How the fallback is filled: tinted with `soft`, neutral with `null`. */
  variant?: AvatarVariants["variant"] | null;
}

/** Connects the avatar with picture and fallback. */
const AvatarContext = createContext<AvatarContext>({});

/** The functions that give the class of each part. */
type AvatarSlots = ReturnType<typeof avatarVariants>;

const SLOTS: Record<string, AvatarSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (
  color: AvatarVariants["color"],
  size: AvatarVariants["size"],
  variant: AvatarVariants["variant"] | null | undefined,
): AvatarSlots =>
  (SLOTS[`${color}|${size}|${variant ?? "none"}`] ??= avatarVariants({
    color,
    size,
    variant: variant ?? undefined,
  }));

/**
 * The classes for a part, `undefined` outside of an `Avatar`. Read in the class of the part, so that a new
 * look reaches it.
 */
const slotsOf = (context: AvatarContext): AvatarSlots | undefined => {
  const size = context.size;
  return size === undefined ? undefined : slotsFor(context.color, size, context.variant);
};

/** Props of the avatar, the frame around picture and fallback. */
interface AvatarRootProps extends Omit<AvatarPrimitive.RootProps, "color" | "class">, AvatarVariants {
  /** Added to our classes, and wins over them. */
  class?: string;
  /**
   * `false` keeps the avatar out of the `AvatarGroup` around it: it takes no look from the group and is not
   * counted.
   */
  [AVATAR_GROUP_CHILD]?: boolean;
}

/** The frame around picture and fallback. In an `AvatarGroup` it takes the look of the group. */
const AvatarRoot = (props: AvatarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "color",
    "size",
    "variant",
    AVATAR_GROUP_CHILD,
  ]);
  const shouldUseContext = local[AVATAR_GROUP_CHILD] !== false;
  const avatarGroupContext = shouldUseContext ? useContext(AvatarGroupContext) : undefined;

  // Getters, so that a new prop and a new look of the group both reach the parts.
  const contextValue: AvatarContext = {
    get color() {
      return local.color ?? (shouldUseContext ? avatarGroupContext?.color : undefined) ?? "default";
    },
    get size() {
      return local.size ?? (shouldUseContext ? avatarGroupContext?.size : undefined) ?? "md";
    },
    get variant() {
      return local.variant ?? (shouldUseContext ? avatarGroupContext?.variant : undefined) ?? null;
    },
  };

  /** The frame itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <AvatarPrimitive.Root class={slotsOf(contextValue)!.base({ class: local.class })} {...rest}>
      {local.children}
    </AvatarPrimitive.Root>
  );

  const group = avatarGroupContext?.register !== undefined ? avatarGroupContext : undefined;
  if (group !== undefined) {
    const id = group.register!();
    // `Show`, because a bare condition would be read again by the group and make the avatar anew.
    return (
      <Show when={() => group.isVisible!(id)}>
        {() => (
          <Provider token={AvatarContext} value={contextValue}>
            {content()}
          </Provider>
        )}
      </Show>
    );
  }

  return (
    <Provider token={AvatarContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the picture, which take all attributes of an `img`. */
interface AvatarImageProps extends Omit<AvatarPrimitive.ImageProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The picture. It appears when it is loaded, until then people see the fallback. */
const AvatarImage = (props: AvatarImageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(AvatarContext);

  return (
    <AvatarPrimitive.Image class={composeSlotClassName(slotsOf(context)?.image, local.class)} {...rest} />
  );
};

/** Props of what stands in place of the picture. */
interface AvatarFallbackProps extends Omit<AvatarPrimitive.FallbackProps, "class" | "color"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The color of the letters, in place of the one of the avatar. */
  color?: AvatarVariants["color"];
  /** The name of the person. Gives the initials and a gradient that is always the same for this name. */
  name?: string;
  /** Narrows the colors a name can get, for example to the hues of a brand. */
  palette?: Partial<AvatarPalette>;
}

/**
 * What people see while the picture loads or when there is none: initials, an icon or a gradient made of a
 * name.
 */
const AvatarFallback = (props: AvatarFallbackProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color", "name", "palette", "style"]);
  const context = useContext(AvatarContext);

  return (
    <AvatarPrimitive.Fallback
      class={composeSlotClassName(slotsOf(context)?.fallback, local.class, {
        color: local.color,
        isNamed: local.name !== undefined,
      })}
      data-slot="avatar-fallback"
      style={
        local.name === undefined ? local.style : { ...nameStyle(local.name, local.palette), ...local.style }
      }
      {...rest}
    >
      {local.children ?? (local.name === undefined ? undefined : initialsOf(local.name))}
    </AvatarPrimitive.Fallback>
  );
};

/** Hands the colours of a name to the stylesheet. */
const nameStyle = (name: string, palette?: Partial<AvatarPalette>): StyleProp => {
  const colors = nameColors(name, palette);
  return { "--avatar-hue": colors.hue, "--avatar-deep-hue": colors.deepHue, "--avatar-tilt": colors.tilt };
};

export { AvatarRoot, AvatarImage, AvatarFallback };

export type { AvatarRootProps, AvatarImageProps, AvatarFallbackProps };
