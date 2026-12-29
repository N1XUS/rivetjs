// Ported from HeroUI v3.2.6 packages/react/src/components/tag/tag.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Tag as TagPrimitive } from "@rivetjs/cdk/tag-group";
import type { TagProps as TagPrimitiveProps, TagRenderProps } from "@rivetjs/cdk/tag-group";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { createContext, signal, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { TagVariants } from "../../../styles/src/components/tag/index.ts";
import { tagVariants } from "../../../styles/src/components/tag/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CloseButtonRoot as CloseButton } from "../close-button/close-button.tsx";
import { TagGroupContext } from "../tag-group/tag-group.tsx";

/** What the tag shares with its remove button. Empty for a button that stands outside of a `Tag`. */
type TagContext = {
  /** How large the tag is, which is said by the group. */
  size?: TagVariants["size"];
  /** The ground of the tag, which is said by the group. */
  variant?: TagVariants["variant"];
  /** Set by a `Tag.RemoveButton` of yours, so that the tag does not add ours. */
  customRemove?: Signal<boolean>;
  /** The state of the tag, which also says whether it can be removed. */
  state?: TagRenderProps;
};

/** Connects the tag with its remove button. */
const TagContext = createContext<TagContext>({});

/** The functions that give the class of each part. */
type TagSlots = ReturnType<typeof tagVariants>;
const SLOTS: Record<string, TagSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (size: TagVariants["size"], variant: TagVariants["variant"]): TagSlots =>
  (SLOTS[`${size ?? "md"}|${variant ?? "default"}`] ??= tagVariants({ size, variant }));

/** Props of one tag. Its size and variant come from the `TagGroup`, not from here. */
interface TagRootProps extends TagPrimitiveProps, TagVariants {}

/** One word in a `TagGroup`: a category, a filter or a keyword that can be selected or removed. */
const TagRoot = (props: TagRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "size", "variant"]);
  const group = useContext(TagGroupContext);
  /** Our class and the one of the app, which may depend on the state of the tag. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsFor(group.size, group.variant).base()) as
      string | ((v: TagRenderProps) => string);
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(group, ["size", "variant"])
      ? (values: TagRenderProps) => renderClass(classOf(), values)
      : classOf();
  const textValue = typeof local.children === "string" ? local.children : undefined;

  return (
    <TagPrimitive class={cls as never} data-slot="tag" textValue={textValue} {...rest}>
      {(renderProps: TagRenderProps) => {
        const contextValue = {
          /** As the group says, which may change it later. */
          get size() {
            return group.size;
          },
          /** As the group says, which may change it later. */
          get variant() {
            return group.variant;
          },
          customRemove: signal(false),
          state: renderProps,
        };
        return (
          <Provider token={TagContext} value={contextValue}>
            {typeof local.children === "function" && !isSlot(local.children) ? (
              (local.children as (v: TagRenderProps) => Content)(renderProps)
            ) : (
              <>
                {local.children as Content}
                {() =>
                  renderProps.allowsRemoving && !contextValue.customRemove() ? <TagRemoveDefault /> : null
                }
              </>
            )}
          </Provider>
        );
      }}
    </TagPrimitive>
  );
};

/** Props of the button that takes the tag away. */
type TagRemoveButtonProps = ButtonPrimitiveProps & {
  /** An icon or a word of yours. @default a cross */
  children?: Content;
};

/** Makes the button for both: the one we add and one of yours. */
const removeButton = (props: TagRemoveButtonProps, context: TagContext): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The class of the button, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      context.state ? slotsFor(context.size, context.variant).removeButton() : undefined,
    ) as string;

  return (
    <CloseButton
      aria-label="Remove tag"
      class={classOf()}
      data-slot="tag-remove-button"
      slot="remove"
      {...rest}
    >
      {local.children}
    </CloseButton>
  );
};

/** The button that a tag gets by itself. It does not count as one of yours. */
const TagRemoveDefault = (): JSX.Element => removeButton({}, useContext(TagContext));

/** A remove button of yours in place of ours. It is only there while the group has `onRemove`. */
const TagRemoveButton = (props: TagRemoveButtonProps): JSX.Element => {
  const context = useContext(TagContext);
  context.customRemove?.set(true);
  if (context.state && !context.state.allowsRemoving) return null as unknown as JSX.Element;
  return removeButton(props, context);
};

export { TagRoot, TagRemoveButton };

export type { TagRootProps, TagRemoveButtonProps };
