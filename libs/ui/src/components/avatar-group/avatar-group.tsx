// Ported from HeroUI v3.2.6 packages/react/src/components/avatar-group/avatar-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { computed, signal, useContext } from "@rivetjs/reactivity";
import { Provider, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { AvatarVariants } from "../../../styles/src/components/avatar/index.ts";
import type { AvatarGroupVariants } from "../../../styles/src/components/avatar-group/index.ts";
import { avatarGroupVariants } from "../../../styles/src/components/avatar-group/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { Avatar } from "../avatar/index.ts";
import type { AvatarRootProps } from "../avatar/index.ts";

import type { AvatarGroupContextValue } from "./avatar-group-context.ts";
import { AVATAR_GROUP_CHILD, AvatarGroupContext } from "./avatar-group-context.ts";
import { createMembers } from "./members.ts";

/** The functions that give the class of each part. */
type AvatarGroupSlots = ReturnType<typeof avatarGroupVariants>;
/** How the avatars are set apart, once the default is filled in. */
type Overlap = NonNullable<AvatarGroupVariants["overlap"]>;

const SLOTS: Record<string, AvatarGroupSlots> = {};
/** The classes of all parts for one look of the group, made once. */
const slotsFor = (isGrid: boolean, overlap: Overlap): AvatarGroupSlots =>
  (SLOTS[`${isGrid}|${overlap}`] ??= avatarGroupVariants({ isGrid, overlap }));

/** The classes for a part, `undefined` outside of an `AvatarGroup`. */
const slotsOf = (context: AvatarGroupContextValue): AvatarGroupSlots | undefined =>
  context.overlap === undefined ? undefined : slotsFor(!!context.isGrid, context.overlap);

/** Marks the count that the group adds itself, to tell it from one that the app wrote. */
const AUTO_COUNT = "__avatar_group_auto_count";

/** Props of the count, an avatar with a number in it. */
interface AvatarGroupCountProps extends Omit<AvatarRootProps, "color" | "children"> {
  /** The text in the circle, such as "+3". */
  children?: Content;
  /** Color of the count. Without it the count takes the color of the group. */
  color?: AvatarVariants["color"];
  /** Set by the group on the count that it adds itself. */
  [AUTO_COUNT]?: boolean;
}

/** The circle at the end that says how many more there are. Write it yourself to set the number, else `max` adds one. */
const AvatarGroupCount = (props: AvatarGroupCountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color", "size", "variant", AUTO_COUNT]);
  const group = useContext(AvatarGroupContext);
  if (local[AUTO_COUNT] !== true) group.registerCount?.();

  return (
    <Avatar
      class={composeSlotClassName(slotsOf(group)?.count, local.class)}
      color={local.color ?? group.color}
      data-slot="avatar-group-count"
      size={local.size ?? group.size}
      variant={local.variant ?? group.variant}
      {...{ [AVATAR_GROUP_CHILD]: false }}
      {...rest}
    >
      <Avatar.Fallback>{local.children}</Avatar.Fallback>
    </Avatar>
  );
};

/** Props of the group: how many avatars it shows and how all of them look. */
interface AvatarGroupRootProps<E extends keyof JSX.IntrinsicElements = "div">
  extends DOMRenderProps<E, undefined>, AvatarGroupVariants {
  /** The avatars, in the order they stand in the row. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /**
   * Size applied to child Avatars (and the overflow count) when they omit size.
   * Defaults to `md` to stay in sync with Avatar.
   * @default "md"
   */
  size?: AvatarVariants["size"];
  /** Color applied to child Avatars (and the overflow count) when they omit color. */
  color?: AvatarVariants["color"];
  /** Variant applied to child Avatars (and the overflow count) when they omit variant. */
  variant?: AvatarVariants["variant"];
  /**
   * Maximum number of avatar children to render.
   * Omit to show all children (no truncation).
   */
  max?: number;
  /**
   * How stacked avatars overlap visually.
   * - `"clip"` — crescent mask (transparent seam; no box-shadow)
   * - `"ring"` — solid box-shadow outline via `--background`
   * Has no effect when `isGrid` is true.
   * @default "clip"
   */
  overlap?: AvatarGroupVariants["overlap"];
}

/** Props of the group that is drawn as a `div`, the default. */
type AvatarGroupRootDivProps = AvatarGroupRootProps &
  Omit<JSX.IntrinsicElements["div"], keyof AvatarGroupRootProps>;

/** A row of avatars that lie on each other a little, or a grid of them. Shows a count for those beyond `max`. */
const AvatarGroupRoot = <E extends keyof JSX.IntrinsicElements = "div">(
  props: AvatarGroupRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AvatarGroupRootDivProps, [
    "children",
    "class",
    "color",
    "isGrid",
    "max",
    "overlap",
    "size",
    "variant",
  ]);
  /** Whether the avatars stand in a grid. */
  const isGrid = (): boolean => local.isGrid ?? false;
  /** How the avatars are set apart, `clip` when nothing is given. */
  const overlap = (): Overlap => local.overlap ?? "clip";

  const total = signal(0);
  const order = signal(0);
  const ownCounts = signal(0);
  const members = createMembers({ total, order, ownCounts });
  const hidden = computed(() => {
    const max = local.max;
    return max == null ? 0 : Math.max(0, total() - Math.max(0, max));
  });
  const hasAutoCount = computed(() => ownCounts() === 0 && hidden() > 0);

  const context: AvatarGroupContextValue = {
    get size() {
      return local.size ?? "md";
    },
    get color() {
      return local.color;
    },
    get variant() {
      return local.variant;
    },
    get isGrid() {
      return isGrid();
    },
    get overlap() {
      return overlap();
    },
    register: members.register,
    registerCount: members.registerCount,
    isVisible: (id) => members.isVisible(id, local.max),
  };

  /** The children, whose avatars sign in anew each time they are made. */
  const freshChildren = (): Content | undefined => {
    members.startOver();
    return local.children;
  };

  /** The row itself, made inside of the provider so that its avatars find the context. */
  const content = () => (
    <dom.div
      class={slotsFor(isGrid(), overlap()).base({ class: local.class })}
      data-slot="avatar-group"
      {...rest}
    >
      {freshChildren()}
      {/* In a function, so that it is made after the children: only then the number of avatars is known. */}
      {() => (
        <Show when={hasAutoCount}>
          {() => <AvatarGroupCount {...{ [AUTO_COUNT]: true }}>{`+${hidden()}`}</AvatarGroupCount>}
        </Show>
      )}
    </dom.div>
  );

  return (
    <Provider token={AvatarGroupContext} value={context}>
      {content()}
    </Provider>
  );
};

export { AvatarGroupRoot, AvatarGroupCount, AvatarGroupContext, AVATAR_GROUP_CHILD };

export type { AvatarGroupRootProps, AvatarGroupRootDivProps, AvatarGroupCountProps };
export type { AvatarGroupContextValue } from "./avatar-group-context.ts";
