import { attachArtifactCard, type ArtifactCardController } from "@rivetjs/cdk/artifact-card";
import { resumedId } from "@rivetjs/cdk/id";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import type { ControlledState } from "@rivetjs/cdk/interactions";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, renderChildren, splitLive } from "../../utils/live.tsx";
import { ArtifactCardContext, LABELS } from "./context.ts";
import type {
  ArtifactCardContextValue,
  ArtifactCardDivProps,
  ArtifactCardLabels,
  ArtifactCardState,
} from "./context.ts";
import { ArtifactCardHead } from "./head.tsx";
import { ArtifactCardActions, ArtifactCardOpen } from "./page.tsx";
import { SLOTS } from "./slots.ts";

/**
 * The room that the page fills: the conversation, or one column of the app. Without a frame around the card
 * the page covers the window.
 */
export const ArtifactCardFrame = (props: ArtifactCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      data-slot="artifact-card-frame"
      {...rest}
      class={composeSlotClassName(SLOTS.frame, local.class)}
      data-artifact-frame=""
    >
      {local.children}
    </div>
  );
};

/** Props of the whole card, which is also the page it grows into. */
export interface ArtifactCardRootProps extends Omit<ArtifactCardDivProps, "children"> {
  /** The name of the document, shown on the card and at the top of the page. */
  title: string;
  /** One line about the document, shown under the title: "Document, 1 page". */
  description?: string;
  /** The icon before the title. @default a sheet of paper */
  icon?: Content;
  /** Whether the page is open: a value, an accessor or a two-way Signal. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** Shows the page at once at the start, for a card whose `isOpen` you do not set. @default false */
  defaultOpen?: boolean;
  /** Called with the new state when somebody opens or closes the page. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<ArtifactCardLabels>;
  /**
   * What stands on the card and in the page. A function gets the state and returns all parts.
   *
   * @default Head, Open and Actions
   */
  children?: Content | ((card: ArtifactCardState) => Content);
}

/** A document in a conversation: a small card that grows into a page and goes back to its place. */
export const ArtifactCardRoot = (props: ArtifactCardRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "title",
    "description",
    "icon",
    "isOpen",
    "defaultOpen",
    "onOpenChange",
    "labels",
  ]);
  const element = createRef<HTMLDivElement>();
  const open: ControlledState<boolean> = controllable<boolean>(
    accessorIfLive(local, "isOpen") as boolean | undefined,
    local.defaultOpen ?? false,
    (isOpen: boolean) => local.onOpenChange?.(isOpen),
  );
  const isShown = signal(untrack(() => open.value()));
  /** Opens or closes the page, wherever its state is kept, and tells the app. */
  const setOpen = (isOpen: boolean) => setControlledValue(open, isOpen);
  const card: ArtifactCardState = {
    isOpen: () => open.value(),
    open: () => setOpen(true),
    close: () => setOpen(false),
  };

  let controller: ArtifactCardController | undefined;
  onCleanup(() => controller?.destroy());
  clientEffect(
    () => {
      const isOpen = open.value();
      const root = element();
      if (!root) return;
      untrack(() => {
        const isFirst = !controller;
        controller ??= attachArtifactCard(root, {
          carries: ["--artifact-card-radius", "--artifact-card-surface"],
          onClose: () => setOpen(false),
          onClosed: () => isShown.set(false),
        });
        // The content first: the page has it when it starts to grow.
        if (isOpen) isShown.set(true);
        controller.set(isOpen, isFirst && !!local.defaultOpen);
      });
    },
    { when: untrack(() => open.value()) ? "load" : "interaction" },
  );

  const context: ArtifactCardContextValue = {
    card,
    isShown,
    title: () => local.title,
    description: () => local.description,
    icon: () => local.icon,
    labels: () => ({ ...LABELS, ...local.labels }),
    titleId: resumedId(),
  };
  /** The markup, in a function because the parts in it read the context. */
  const body = () => (
    <div
      ref={element}
      data-slot="artifact-card"
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-artifact=""
      data-state="closed"
    >
      <div
        class={SLOTS.surface()}
        aria-labelledby={context.titleId}
        data-artifact-surface=""
        data-slot="artifact-card-surface"
        data-state="closed"
        role={isShown() ? "dialog" : "group"}
      >
        {local.children == null ? (
          <>
            <ArtifactCardHead />
            <ArtifactCardOpen />
            <ArtifactCardActions />
          </>
        ) : (
          renderChildren(local.children, card)
        )}
      </div>
    </div>
  );
  return (
    <Provider token={ArtifactCardContext} value={context}>
      {body()}
    </Provider>
  );
};
