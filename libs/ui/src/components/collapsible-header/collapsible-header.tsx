import { attachCollapsibleHeader } from "@rivetjs/cdk/collapsible-header";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { collapsibleHeaderVariants } from "../../../styles/src/components/collapsible-header/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** The classes of the parts, made once. They are the same for both variants. */
const SLOTS = collapsibleHeaderVariants();

/** Props of the parts that are drawn as a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Props of a page header that folds while people scroll. */
interface CollapsibleHeaderRootProps extends Omit<
  JSX.IntrinsicElements["header"],
  "class" | "children" | "onProgress"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The parts of the header: a cover or a title, a search field, buttons. */
  children?: Content;
  /** `cover`: a picture folds into a bar. `large-title`: a large title moves to the middle of the bar. @default "large-title" */
  variant?: "cover" | "large-title";
  /** Lets the header come to rest open or folded, never between. @default true */
  isSettling?: boolean;
  /** Called while it folds: 0 open, 1 folded. Read once. */
  onProgress?: (progress: number) => void;
}

/**
 * A page header that folds into a bar with the scroll. Make it the first child of what scrolls, as it sticks
 * to the top there.
 */
const CollapsibleHeaderRoot = (props: CollapsibleHeaderRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isSettling", "onProgress", "ref", "variant"]);
  const root = createRef<HTMLElement>();
  clientEffect(
    () => {
      const element = root();
      if (!element) return;
      const header = attachCollapsibleHeader(element, {
        /** Read at each use, so that a later change counts. */
        get isSettling() {
          return untrack(() => local.isSettling);
        },
        onProgress: untrack(() => local.onProgress),
      });
      onCleanup(() => header.destroy());
    },
    { when: "visible" },
  );
  return (
    <header
      data-slot="collapsible-header"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={collapsibleHeaderVariants({ variant: local.variant }).base({ class: local.class })}
      data-collapsible-header=""
    >
      {(local.variant ?? "large-title") === "large-title" ? (
        <div class={SLOTS.background()} data-slot="collapsible-header-background" />
      ) : null}
      {local.children}
    </header>
  );
};

/** The picture of the `cover` variant, with the shade that keeps the text readable. */
const CollapsibleHeaderCover = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="collapsible-header-cover"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.cover, local.class)}
      data-header-cover=""
    >
      <div class={SLOTS.picture()} data-slot="collapsible-header-picture">
        {local.children}
      </div>
      <div class={SLOTS.shade()} />
      <div class={SLOTS.tint()} />
    </div>
  );
};

/** A round picture of the `cover` variant that shrinks into the bar. */
const CollapsibleHeaderAvatar = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="collapsible-header-avatar"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.avatar, local.class)}
    >
      {local.children}
    </div>
  );
};

/** Props of the line below the title. */
interface CollapsibleHeaderSubtitleProps extends Omit<JSX.IntrinsicElements["p"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The text of the line, a few words. */
  children?: Content;
}
/** Props of the heading of the page. */
interface CollapsibleHeaderTitleProps extends Omit<
  JSX.IntrinsicElements["h1"],
  "class" | "children" | "render"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The name of the page, short enough for one line. */
  children?: Content;
  /** Another heading, for a header that is not the one of the page: spread the props it gets on an `h2`. */
  render?: DOMRenderProps<"h1", undefined>["render"];
}

/** The heading of the page, one line that moves into the bar. */
const CollapsibleHeaderTitle = (props: CollapsibleHeaderTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "render"]);
  if (local.render) {
    return local.render(
      {
        "data-slot": "collapsible-header-title",
        ...rest,
        ref: local.ref,
        class: () => composeSlotClassName(SLOTS.title, local.class),
        "data-header-title": "",
        children: () => local.children,
      },
      undefined,
    );
  }
  return (
    <h1
      data-slot="collapsible-header-title"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.title, local.class)}
      data-header-title=""
    >
      {local.children}
    </h1>
  );
};

/** One line below the title of the `cover` variant. Gone when folded. */
const CollapsibleHeaderSubtitle = (props: CollapsibleHeaderSubtitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <p
      data-slot="collapsible-header-subtitle"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.subtitle, local.class)}
    >
      {local.children}
    </p>
  );
};

/** A search field of the `large-title` variant, 40px high. It folds first; the focus in it opens the header. */
const CollapsibleHeaderSearch = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="collapsible-header-search"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.search, local.class)}
      data-header-fold=""
    >
      <div class={SLOTS.searchContent()}>{local.children}</div>
    </div>
  );
};

/** Props of a group of buttons in the bar. */
interface CollapsibleHeaderActionsProps extends DivProps {
  /** The corner of the bar the buttons stand in. @default "end" */
  side?: "start" | "end";
}

/** Buttons in a corner of the bar. They stay where they are. */
const CollapsibleHeaderActions = (props: CollapsibleHeaderActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "side"]);
  return (
    <div
      data-slot="collapsible-header-actions"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.actions, local.class)}
      data-side={local.side ?? "end"}
    >
      {local.children}
    </div>
  );
};

export {
  CollapsibleHeaderRoot,
  CollapsibleHeaderCover,
  CollapsibleHeaderAvatar,
  CollapsibleHeaderTitle,
  CollapsibleHeaderSubtitle,
  CollapsibleHeaderSearch,
  CollapsibleHeaderActions,
};
export type {
  CollapsibleHeaderRootProps,
  DivProps as CollapsibleHeaderCoverProps,
  DivProps as CollapsibleHeaderAvatarProps,
  DivProps as CollapsibleHeaderSearchProps,
  CollapsibleHeaderTitleProps,
  CollapsibleHeaderSubtitleProps,
  CollapsibleHeaderActionsProps,
};
