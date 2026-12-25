// CollapsibleHeader: a page header that folds into a bar while the content scrolls. Spec:
// docs/design/specs/2026-12-23-touch-components-design.md.
// - The folding is CSS on the scroll timeline (collapsible-header.css), so it works before any code is there.
// - `attachCollapsibleHeader` of `@rivetjs/cdk/collapsible-header` rests it open or folded, stretches it, reports the progress, and
//   is the clock in browsers without a scroll timeline.
// - It is the first child of what scrolls. There it is sticky and 0 high; an overlay above the scroller would swallow drags.
import { attachCollapsibleHeader } from "@rivetjs/cdk/collapsible-header";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { collapsibleHeaderVariants } from "../../../styles/src/components/collapsible-header/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = collapsibleHeaderVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

/* -------------------------------------------------------------------------------------------------
 * CollapsibleHeader Root
 * -----------------------------------------------------------------------------------------------*/
interface CollapsibleHeaderRootProps extends Omit<JSX.IntrinsicElements["header"], "class" | "children" | "ref" | "onProgress"> {
  class?: string;
  children?: Content;
  /** `cover`: a picture folds into a bar. `large-title`: a large title moves to the middle of the bar. @default "large-title" */
  variant?: "cover" | "large-title";
  /** Comes to rest open or folded, never between. @default true */
  isSettling?: boolean;
  /** Called while it folds: 0 open, 1 folded. Read once. */
  onProgress?: (progress: number) => void;
}

const CollapsibleHeaderRoot = (props: CollapsibleHeaderRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isSettling", "onProgress", "variant"]);
  const root = createRef<HTMLElement>();
  clientEffect(
    () => {
      const element = root();
      if (!element) return;
      const header = attachCollapsibleHeader(element, {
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
      {...rest}
      ref={root}
      class={collapsibleHeaderVariants({ variant: local.variant }).base({ class: local.class })}
      data-slot="collapsible-header"
      data-collapsible-header=""
    >
      {(local.variant ?? "large-title") === "large-title" ? <div class={SLOTS.background()} data-slot="collapsible-header-background" /> : null}
      {local.children}
    </header>
  );
};

/* -------------------------------------------------------------------------------------------------
 * CollapsibleHeader parts
 * -----------------------------------------------------------------------------------------------*/
/** The picture of the `cover` variant, with the shade that keeps the text readable. */
const CollapsibleHeaderCover = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.cover, local.class)} data-slot="collapsible-header-cover" data-header-cover="">
      <div class={SLOTS.picture()} data-slot="collapsible-header-picture">
        {local.children}
      </div>
      <div class={SLOTS.shade()} />
      <div class={SLOTS.tint()} />
    </div>
  );
};

/** A round picture that shrinks into the bar. */
const CollapsibleHeaderAvatar = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.avatar, local.class)} data-slot="collapsible-header-avatar">
      {local.children}
    </div>
  );
};

interface CollapsibleHeaderTitleProps extends Omit<JSX.IntrinsicElements["h1"], "class" | "children" | "ref"> {
  class?: string;
  children?: Content;
}

/** The heading of the page, one line. */
const CollapsibleHeaderTitle = (props: CollapsibleHeaderTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <h1 {...rest} class={composeSlotClassName(SLOTS.title, local.class)} data-slot="collapsible-header-title" data-header-title="">
      {local.children}
    </h1>
  );
};

/** One line below the title of the `cover` variant. Gone when folded. */
const CollapsibleHeaderSubtitle = (props: CollapsibleHeaderTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <p {...rest} class={composeSlotClassName(SLOTS.subtitle, local.class)} data-slot="collapsible-header-subtitle">
      {local.children}
    </p>
  );
};

/** A search field of the `large-title` variant, 40px high. It folds first; the focus in it opens the header. */
const CollapsibleHeaderSearch = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.search, local.class)} data-slot="collapsible-header-search" data-header-fold="">
      <div class={SLOTS.searchContent()}>{local.children}</div>
    </div>
  );
};

interface CollapsibleHeaderActionsProps extends DivProps {
  /** Which corner. @default "end" */
  side?: "start" | "end";
}

/** Buttons in a corner of the bar. They stay where they are. */
const CollapsibleHeaderActions = (props: CollapsibleHeaderActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "side"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.actions, local.class)} data-slot="collapsible-header-actions" data-side={local.side ?? "end"}>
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
  CollapsibleHeaderTitleProps as CollapsibleHeaderSubtitleProps,
  CollapsibleHeaderActionsProps,
};
