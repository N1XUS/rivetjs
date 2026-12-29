import { attachUndoBar } from "@rivetjs/cdk/undo-bar";
import type { UndoBarController, UndoBarOptions, UndoBarState } from "@rivetjs/cdk/undo-bar";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { undoBarVariants } from "../../../styles/src/components/undo-bar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { UndoBarBar } from "./bar.tsx";
import { UndoBarContext } from "./context.ts";
import type { UndoBarContextValue, UndoBarControls } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { UndoBarLabels, UndoBarWord } from "./labels.ts";

const SLOTS = undoBarVariants();

/** What an app passes to delete the row for real, and to know where it stands. */
export interface UndoBarRootProps extends PartProps<"div"> {
  /** `UndoBar.Content`: the row, and an `UndoBar.Error` if you want one of your own. */
  children?: Content;
  /**
   * What the row folds into, as a function: an `UndoBar.Bar` with your own parts.
   *
   * @default UndoBar.Bar with Ring, Label and Undo
   */
  bar?: (bar: UndoBarControls) => Content;
  /** The row is deleted, or waits to be. A value, an accessor or a two-way Signal. Change it from outside to fold or to unfold the row. */
  isDeleted?: boolean | Signal<boolean> | (() => boolean);
  /** Called with `true` when the row folds and with `false` when it comes back. */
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
  /** Called with every change. `"failed"` comes with what `onCommit` was rejected with. */
  onStateChange?: (state: UndoBarState, error?: unknown) => void;
  /** What a screen reader hears when the row folds. In a list, say which one: "Harbour photos deleted". @default labels.deleted */
  announcement?: string;
  /** The words, for another language or another tone. */
  labels?: Partial<UndoBarLabels>;
}

/** A deletion that failed, for the message in the row. */
interface Failure {
  /** What `onCommit` was rejected with. */
  error: unknown;
}

/** A list row that folds into a small bar when it is deleted, and waits there for a change of mind. */
export const UndoBarRoot = (props: UndoBarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "announcement",
    "bar",
    "children",
    "class",
    "duration",
    "isDeleted",
    "labels",
    "onCommit",
    "onDeletedChange",
    "onStateChange",
    "onUndo",
    "ref",
  ]);
  const root = createRef<HTMLDivElement>();
  const own = signal(false);
  /** Whether the row is deleted: what the app says, else what we know. */
  const isDeleted = (): boolean => {
    const given = local.isDeleted;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  /** Looks up a word of the bar: the one of the app, or ours. */
  const word = (name: UndoBarWord): string => local.labels?.[name] ?? DEFAULT_LABELS[name];
  /** What a screen reader hears when the row folds. */
  const announcement = (): string => local.announcement ?? word("deleted");
  /** What the row says when `onCommit` failed with this error. */
  const messageOf = (error: unknown): string => {
    const text = local.labels?.failed ?? DEFAULT_LABELS.failed;
    return typeof text === "function" ? text(error) : text;
  };
  const wasDeleted = untrack(isDeleted);
  const state = signal<UndoBarState>(wasDeleted ? "gone" : "idle");
  /** Why the last deletion failed. A box, because the reason itself may be `undefined`. */
  const failed = signal<Failure | undefined>(undefined);

  /** Stores whether the row is deleted where that is held, and tells the app. */
  const setDeleted = (next: boolean): void => {
    if (untrack(isDeleted) === next) return;
    const given = untrack(() => local.isDeleted);
    if (given === undefined) own.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onDeletedChange?.(next);
  };
  /** Connects the behaviour to the props and signals here. Getters keep a live prop live. */
  const createOptions = (): UndoBarOptions => {
    const options: UndoBarOptions = {
      get duration() {
        return untrack(() => local.duration);
      },
      get announcement() {
        return untrack(announcement);
      },
      errorMessage: (error) => untrack(() => messageOf(error)),
      onCommit: () => local.onCommit?.(),
      onUndo: () => local.onUndo?.(),
      onStateChange(to, error) {
        failed.set(to === "failed" ? { error } : undefined);
        state.set(to);
        local.onStateChange?.(to, error);
        setDeleted(to === "pending" || to === "gone");
      },
    };
    return options;
  };
  let attached: UndoBarController | undefined;
  /** Attaches the behaviour at its first use, so that a page nobody touches runs nothing. */
  const controller = (): UndoBarController | undefined =>
    untrack(() => {
      const element = root();
      return element ? (attached ??= attachUndoBar(element, createOptions())) : undefined;
    });
  let last = wasDeleted;
  clientEffect(
    () => {
      const next = isDeleted();
      if (next === last) return;
      last = next;
      if (next) controller()?.remove();
      else controller()?.undo();
    },
    { when: "interaction" },
  );
  onCleanup(() => attached?.destroy());

  const controls: UndoBarControls = {
    state,
    error: () => failed()?.error,
    remove: () => controller()?.remove(),
    undo: () => controller()?.undo(),
    commit: () => controller()?.commit(),
  };
  const context: UndoBarContextValue = {
    controls,
    dismiss: () => controller()?.dismiss(),
    word,
    announcement,
    failure() {
      const given = failed();
      return given ? messageOf(given.error) : "";
    },
  };
  /** Draws the bar of the app, or ours. A function: the parts in it read the context. */
  const bar = (): Content => local.bar?.(controls) ?? <UndoBarBar />;

  return (
    <div
      data-slot="undo-bar"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-state={wasDeleted ? "gone" : "idle"}
      data-undo-bar=""
    >
      <div aria-hidden="true" class={SLOTS.skin()} data-slot="undo-bar-skin" data-undo-skin="" />
      <Provider token={UndoBarContext} value={context}>
        {local.children}
        {bar()}
      </Provider>
      <div role="status" class={SLOTS.status()} data-slot="undo-bar-status" data-undo-status="" />
    </div>
  );
};
