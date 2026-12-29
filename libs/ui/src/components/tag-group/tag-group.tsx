// Ported from HeroUI v3.2.6 packages/react/src/components/tag-group/tag-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TagGroup as TagGroupPrimitive, TagList as TagListPrimitive } from "@rivetjs/cdk/tag-group";
import type {
  TagGroupProps as TagGroupPrimitiveProps,
  TagListProps as TagListPrimitiveProps,
  TagListRenderProps,
} from "@rivetjs/cdk/tag-group";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { TagVariants } from "../../../styles/src/components/tag/index.ts";
import { tagGroupVariants } from "../../../styles/src/components/tag-group/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { accessorIfLive, hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { moveTags } from "../../utils/wrap-motion.ts";
import { DescriptionRoot } from "../description/description.tsx";
import { ErrorMessageRoot } from "../error-message/error-message.tsx";
import { LabelRoot } from "../label/label.tsx";
import { isSlot } from "@rivetjs/runtime/slot";
import { DEV } from "#dev";

/** What the group shares with its list and tags. Empty for parts that stand outside of a `TagGroup`. */
type TagGroupContext = {
  /** Set inside of a `TagGroup`: parts outside of one take only the classes of the app. */
  inTagGroup?: boolean;
  /** How large all tags of the group are. */
  size?: TagVariants["size"];
  /** The ground of all tags of the group. */
  variant?: TagVariants["variant"];
  /** Whether tags move to their new places when one comes or goes. */
  isAnimated?: boolean | undefined;
};

/** Connects the group with its list and tags. */
const TagGroupContext = createContext<TagGroupContext>({});

/** The functions that give the class of each part. */
type TagGroupSlots = ReturnType<typeof tagGroupVariants>;
let SLOTS: TagGroupSlots | undefined;
/** The classes of all parts, made at the first use. */
const tagGroupSlots = (): TagGroupSlots => (SLOTS ??= tagGroupVariants());
/** The classes for a part, `undefined` outside of a `TagGroup`. */
const slotsOf = (context: TagGroupContext): TagGroupSlots | undefined =>
  context.inTagGroup ? tagGroupSlots() : undefined;

/** Props of the group, which decides how its tags look and what can be done with them. */
type TagGroupRootProps<T extends object = object> = Omit<TagGroupPrimitiveProps, "children"> & {
  /** How large all tags of the group are. @default "md" */
  size?: TagVariants["size"];
  /** The ground of all tags: `surface` stands out on a grey ground. @default "default" */
  variant?: TagVariants["variant"];
  /** Whether tags of `items` move to their new places when one comes or goes. @default true */
  isAnimated?: boolean;
  /**
   * The name of the group above the tags. With it the children are the tags themselves, without a
   * `TagGroup.List`.
   */
  label?: Content;
  /** A hint below the tags. With it the children are the tags themselves, without a `TagGroup.List`. */
  description?: Content;
  /**
   * What is wrong with the choice, below the hint. With it the children are the tags, without a
   * `TagGroup.List`.
   */
  errorMessage?: Content;
} & (
    | {
        /** Left out: the tags are written by hand. */
        items?: undefined;
        /** The tags, or `TagGroup.List` with a label and texts of yours around it. */
        children?: TagGroupPrimitiveProps["children"];
      }
    | {
        /** The data behind the tags. `children` then turns one entry into a `Tag`. */
        items: Iterable<T>;
        /** Makes the tag of one entry of `items`. */
        children?: (item: T) => Content;
      }
  );

/** Several tags that are walked through by arrow keys, selected and removed. */
const TagGroupRoot = <T extends object = object>(props: TagGroupRootProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as TagGroupRootProps, [
    "children",
    "class",
    "description",
    "errorMessage",
    "isAnimated",
    "items",
    "label",
    "size",
    "variant",
  ]);
  // Parts written by hand win over `items`. Decided once, when the group is made.
  const compound = local.items !== undefined && isSlot(local.children);
  if (DEV && compound) DEV.itemsIgnored("TagGroup");
  const auto =
    !compound &&
    (local.label !== undefined ||
      local.description !== undefined ||
      local.errorMessage !== undefined ||
      local.items !== undefined);
  const contextValue: TagGroupContext = hasLiveProp(local, ["size", "variant", "isAnimated"])
    ? {
        inTagGroup: true,
        /** The size given to the group, which may change later. */
        get size() {
          return local.size;
        },
        /** The variant given to the group, which may change later. */
        get variant() {
          return local.variant;
        },
        /** Whether tags move, which may change later. */
        get isAnimated() {
          return local.isAnimated;
        },
      }
    : { inTagGroup: true, size: local.size, variant: local.variant, isAnimated: local.isAnimated };
  /** The group itself, made inside of the provider so that its tags find the context. */
  const content = () => (
    <TagGroupPrimitive
      class={tagGroupSlots().base({ class: local.class })}
      data-slot="tag-group"
      {...(rest as TagGroupPrimitiveProps)}
    >
      {auto ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          <TagGroupList items={accessorIfLive(local, "items") as Iterable<object> | undefined}>
            {local.children as never}
          </TagGroupList>
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          {local.errorMessage !== undefined && <ErrorMessageRoot>{local.errorMessage}</ErrorMessageRoot>}
        </>
      ) : (
        (local.children as TagGroupPrimitiveProps["children"])
      )}
    </TagGroupPrimitive>
  );

  return (
    <Provider token={TagGroupContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the row that holds the tags. */
type TagGroupListProps<T extends object = object> = TagListPrimitiveProps<T> & {};

/** The tags themselves, in rows that wrap. Label and texts stand beside it in the group. */
const TagGroupList = <T extends object = object>(props: TagGroupListProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props as TagGroupListProps, ["children", "class"]);
  const context = useContext(TagGroupContext);
  /** Our class and the one of the app, which may depend on the state of the list. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.list()) as
      string | ((v: TagListRenderProps) => string);
  const cls = hasLiveProp(local, ["class"])
    ? (values: TagListRenderProps) => renderClass(classOf(), values)
    : classOf();

  // The mark is the same on the server, where nothing says whether `items` will ever change.
  const isMoving = props.items !== undefined && context.isAnimated !== false;

  return (
    <TagListPrimitive
      class={cls as never}
      data-slot="tag-group-list"
      data-wrap-motion={isMoving ? "" : undefined}
      beforeRowsChange={
        isMoving || hasLiveProp(context, ["isAnimated"])
          ? moveTags('[data-slot="tag-group"]', () => context.isAnimated)
          : undefined
      }
      {...(rest as TagListPrimitiveProps<object>)}
    >
      {local.children as never}
    </TagListPrimitive>
  );
};

export { TagGroupRoot, TagGroupList, TagGroupContext };

export type { TagGroupRootProps, TagGroupListProps };
