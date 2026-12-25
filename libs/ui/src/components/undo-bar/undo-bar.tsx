// UndoBar: a list row that folds into a small bar when it is deleted, and waits there for a change of mind.
// Spec: docs/design/specs/2026-12-24-small-components-design.md.
// - Behaviour is `attachUndoBar` of `@rivetjs/cdk/undo-bar`; this file is markup, labels and who knows that the row is deleted.
// - The server renders the row and the hidden bar. Nothing runs before the first press.
import { Button } from "@rivetjs/cdk/button";
import { attachUndoBar } from "@rivetjs/cdk/undo-bar";
import type { UndoBarController } from "@rivetjs/cdk/undo-bar";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Trash2 } from "lucide";

import { undoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = undoBarVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> & { class?: string; children?: Content };

const UndoBarContext = createContext<{ bar?: () => UndoBarController | undefined }>({});

/* -------------------------------------------------------------------------------------------------
 * UndoBar Root
 * -----------------------------------------------------------------------------------------------*/
interface UndoBarRootProps extends DivProps {
  /** `UndoBar.Content`: the row. */
  children?: Content;
  /** The row is deleted, or waits to be. A value, an accessor or a two-way Signal. Change it from outside to fold or to unfold the row. */
  isDeleted?: boolean | Signal<boolean> | (() => boolean);
  /** `true` when the row folds, `false` when it comes back. */
  onDeletedChange?: (isDeleted: boolean) => void;
  /**
   * How many milliseconds the bar waits. `Infinity` waits until something else ends it.
   *
   * @default 5000
   */
  duration?: number;
  /**
   * The time is over: delete it for real. Called exactly once for each deletion that was not taken back, also when the person leaves
   * the page or the row is removed first. Return a promise and the row comes back when it is rejected.
   */
  onCommit?: () => unknown;
  /** Taken back with the button in the bar. */
  onUndo?: () => void;
  /** Text of the bar. @default "Deleted" */
  label?: string;
  /** @default "Undo" */
  undoLabel?: string;
  /** What a screen reader hears when the row folds. In a list, say which one: "Harbour photos deleted". @default label */
  announcement?: string;
  /** Shown in the row and said when `onCommit` failed. @default "Could not delete it. Try again." */
  errorLabel?: string;
}

const UndoBarRoot = (props: UndoBarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "announcement",
    "children",
    "class",
    "duration",
    "errorLabel",
    "isDeleted",
    "label",
    "onCommit",
    "onDeletedChange",
    "onUndo",
    "undoLabel",
  ]);
  const root = createRef<HTMLDivElement>();
  const own = signal(false);
  const isDeleted = (): boolean => {
    const given = local.isDeleted;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  const label = (): string => local.label ?? "Deleted";
  const announcement = (): string => local.announcement ?? label();
  const wasDeleted = untrack(isDeleted);

  let bar: UndoBarController | undefined;
  const attach = (): UndoBarController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (bar ??= attachUndoBar(element, {
        get duration() {
          return untrack(() => local.duration);
        },
        get announcement() {
          return untrack(announcement);
        },
        get errorMessage() {
          return untrack(() => local.errorLabel ?? "Could not delete it. Try again.");
        },
        onCommit: () => local.onCommit?.(),
        onUndo: () => local.onUndo?.(),
        onStateChange(state) {
          const next = state === "pending" || state === "gone";
          if (untrack(isDeleted) === next) return;
          const given = untrack(() => local.isDeleted);
          if (given === undefined) own.set(next);
          else if (typeof given === "function" && "set" in given) given.set(next);
          local.onDeletedChange?.(next);
        },
      }));
    });
  let last = wasDeleted;
  clientEffect(
    () => {
      const next = isDeleted();
      if (next === last) return;
      last = next;
      if (next) attach()?.remove();
      else attach()?.undo();
    },
    { when: "interaction" },
  );
  onCleanup(() => bar?.destroy());

  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="undo-bar"
      data-state={wasDeleted ? "gone" : "idle"}
      data-undo-bar=""
    >
      <div aria-hidden="true" class={SLOTS.skin()} data-slot="undo-bar-skin" data-undo-skin="" />
      <Provider token={UndoBarContext} value={{ bar: attach }}>
        {local.children}
      </Provider>
      <div role="group" aria-label={announcement()} class={SLOTS.pill()} data-slot="undo-bar-pill" data-undo-pill="">
        <svg aria-hidden="true" class={SLOTS.ring()} data-slot="undo-bar-ring" fill="none" viewBox="0 0 20 20">
          <circle class={SLOTS.track()} cx="10" cy="10" r="8" />
          <circle class={SLOTS.time()} cx="10" cy="10" data-undo-ring="" r="8" />
        </svg>
        <span dir="auto" class={SLOTS.label()} data-slot="undo-bar-label">
          {label()}
        </span>
        {/* The cdk Button: of two quick taps Safari sends the first one no `click`, its press sends it itself. */}
        <Button class={SLOTS.undo()} data-slot="undo-bar-undo" data-undo-button="" onPress={() => attach()?.undo()}>
          {local.undoLabel ?? "Undo"}
        </Button>
      </div>
      <div role="status" class={SLOTS.status()} data-slot="undo-bar-status" data-undo-status="" />
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * UndoBar Content
 * -----------------------------------------------------------------------------------------------*/
interface UndoBarContentProps extends DivProps {
  /** What the row shows, with an `UndoBar.Trigger` in it. */
  children?: Content;
}

const UndoBarContent = (props: UndoBarContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.content, local.class)} data-slot="undo-bar-content" data-undo-content="">
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * UndoBar Trigger
 * -----------------------------------------------------------------------------------------------*/
interface UndoBarTriggerProps extends Omit<ButtonRootProps, "class"> {
  /** Say what it deletes: "Delete Harbour photos". */
  "aria-label"?: string;
  class?: string;
}

const UndoBarTrigger = (props: UndoBarTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPress"]);
  const context = useContext(UndoBarContext);
  return (
    <ButtonRoot
      isIconOnly
      variant="ghost"
      {...rest}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      data-slot="undo-bar-trigger"
      data-undo-trigger=""
      onPress={(event) => {
        local.onPress?.(event);
        context.bar?.()?.remove();
      }}
    >
      {local.children ?? <Icon icon={Trash2} />}
    </ButtonRoot>
  );
};

export { UndoBarRoot, UndoBarContent, UndoBarTrigger };
export type { UndoBarRootProps, UndoBarContentProps, UndoBarTriggerProps };
