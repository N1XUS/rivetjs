import { useLocale } from "@rivetjs/cdk/i18n";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { runNoticeVariants } from "../../../styles/src/components/run-notice/index.ts";
import { clockTime } from "../../utils/clock-time.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { RunMark } from "../../utils/run-mark.tsx";
import type { RunMarkStatus } from "../../utils/run-mark.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = runNoticeVariants();

/**
 * Why an answer broke off. `restored`: the connection is back, shown for a moment before the answer goes on.
 */
type RunNoticeReason = "stopped" | "offline" | "limit" | "failed" | "restored";

/**
 * The words for each reason, for another language or another tone. Each one that is missing stays English.
 */
interface RunNoticeLabels {
  /** Shown when somebody has stopped the answer. @default "You stopped here" */
  stopped: string;
  /** Shown while there is no connection. @default "Connection lost" */
  offline: string;
  /**
   * Shown at a limit, made from the time it ends when the app gave `until`.
   *
   * @default "Limit reached until 14:05"
   */
  limit: (until: string | undefined) => string;
  /** Shown when the answer ended in an error. @default "Something broke" */
  failed: string;
  /** Shown for a moment when the connection is back. @default "Connected again" */
  restored: string;
  /** Words of the button. Without words there is no button. @default "Continue", "Try now", none for a limit, "Try again" */
  actions: Partial<Record<RunNoticeReason, string>>;
}

const ACTIONS: Partial<Record<RunNoticeReason, string>> = {
  stopped: "Continue",
  offline: "Try now",
  failed: "Try again",
};
const LABELS: Omit<RunNoticeLabels, "actions"> = {
  stopped: "You stopped here",
  offline: "Connection lost",
  limit: (until) => (until ? `Limit reached until ${until}` : "Limit reached"),
  failed: "Something broke",
  restored: "Connected again",
};
const MARKS: Record<RunNoticeReason, RunMarkStatus> = {
  stopped: "stopped",
  offline: "waiting",
  limit: "waiting",
  failed: "failed",
  restored: "done",
};

/** What `useRunNotice()` returns: the reason, its words and what the button does. */
interface RunNoticeState {
  /** The reason that is shown; the last one while the line folds away. */
  reason: () => RunNoticeReason;
  /** Whether there is a reason now, so the line is not folded away. */
  isOpen: () => boolean;
  /** The words that say why it broke off; the last ones while the line folds away. */
  text: () => string;
  /** Words of the button, or nothing when there is none. */
  actionLabel: () => string | undefined;
  /** What a press on the button does. */
  act: () => void;
}

const RunNoticeContext = createContext<RunNoticeState | undefined>(undefined);
/** State of the notice, for your own parts inside a `RunNotice`. */
const useRunNotice = (): RunNoticeState => {
  const context = useContext(RunNoticeContext);
  if (!context) throw new Error("RunNotice parts must be rendered inside RunNotice.");
  return context;
};

/** Props of the line below an answer that broke off. */
interface RunNoticeRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Why it broke off. Nothing: the answer goes on, the line is folded away. */
  reason?: RunNoticeReason | undefined;
  /** When the limit ends: a moment, or a text of yours. */
  until?: Date | number | string;
  /** Time zone of `until`. Give it when the server draws the page: it may stand in another one than the reader. */
  timeZone?: string;
  /** The button was pressed. Set `reason` to nothing when the answer goes on. */
  onAction?: (reason: RunNoticeReason) => void;
  /** Words of the button for this reason, such as "Use Quick" at a limit. */
  actionLabel?: string;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<RunNoticeLabels>;
  /**
   * The parts in your order, with content of yours between them.
   *
   * @default RunNotice.Mark, RunNotice.Text and RunNotice.Action
   */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * Why an answer broke off, in one line with one button. It comes out from under the text and folds back when
 * the answer goes on.
 */
const RunNoticeRoot = (props: RunNoticeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "actionLabel",
    "children",
    "class",
    "labels",
    "onAction",
    "reason",
    "ref",
    "timeZone",
    "until",
  ]);
  const { locale } = useLocale();
  const root = createRef<HTMLDivElement>();
  /** What the line said last, which it keeps while it folds away. */
  let last: {
    /** Why the answer broke off, which picks the sign. */
    reason: RunNoticeReason;
    /** The words of the line for this reason. */
    text: string;
    /** The words of the button, `undefined` when there is none. */
    action: string | undefined;
  } = {
    reason: "stopped",
    text: "",
    action: undefined,
  };
  /** What the line says now. It stays while the line folds away, though the app has taken the reason back. */
  const shown = (): typeof last => {
    const { reason } = local;
    if (!reason) return last;
    const until = local.until === undefined ? undefined : clockTime(local.until, locale, local.timeZone);
    const text =
      reason === "limit"
        ? (local.labels?.limit ?? LABELS.limit)(until)
        : (local.labels?.[reason] ?? LABELS[reason]);
    // The button keeps its words while it fades.
    const action =
      reason === "restored"
        ? last.action
        : (local.actionLabel ?? local.labels?.actions?.[reason] ?? ACTIONS[reason]);
    return (last = { reason, text, action });
  };
  const state: RunNoticeState = {
    reason: () => shown().reason,
    isOpen: () => local.reason !== undefined,
    text: () => shown().text,
    actionLabel: () => shown().action,
    act: () => untrack(() => local.reason && local.onAction?.(local.reason)),
  };
  clientEffect(
    () => {
      if (state.isOpen()) return;
      const element = untrack(root);
      // The button folds away under the focus.
      if (element?.contains(document.activeElement)) element.focus({ preventScroll: true });
    },
    { when: "interaction" },
  );
  /** What stands in the line, in a function because the parts in it read the context. */
  const line = (): Content =>
    local.children ?? (
      <>
        <RunNoticeMark />
        <RunNoticeText />
        <RunNoticeAction />
      </>
    );
  return (
    <div
      data-slot="run-notice"
      role="status"
      {...rest}
      ref={(element) => {
        (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-open={state.isOpen() ? "true" : undefined}
      data-reason={state.reason()}
      tabIndex={-1}
    >
      <div class={SLOTS.fold()} inert={!state.isOpen()}>
        <div class={SLOTS.line()}>
          <Provider token={RunNoticeContext} value={state}>
            {line()}
          </Provider>
        </div>
      </div>
    </div>
  );
};

/** The sign at the start of the line, which follows the reason: stopped, waiting, failed or done. */
const RunNoticeMark = (props: {
  /** Added to the classes of the sign, and wins over them. */
  class?: string;
}): JSX.Element => {
  const notice = useRunNotice();
  return <RunMark class={props.class} data-slot="run-notice-mark" status={MARKS[notice.reason()]} />;
};

/** Props of a part that is a `span`: its attributes and a class. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The words that say why it broke off. Another reason changes them in place. */
const RunNoticeText = (
  props: SpanProps & {
    /** Your content in place of the words for this reason. */
    children?: Content;
  },
): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const notice = useRunNotice();
  return (
    <span data-slot="run-notice-text" {...rest} class={composeSlotClassName(SLOTS.text, local.class)}>
      {local.children ?? <StatusLine words={notice.text()} />}
    </span>
  );
};

/** Props of the one button, those of `Button`. */
interface RunNoticeActionProps extends Omit<ButtonRootProps, "class" | "children"> {
  /**
   * Your content on the button. With it the button is there for every reason but `restored`.
   *
   * @default the words for this reason
   */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The one button that goes on with the answer. An `onPress` of yours runs instead of `onAction`. */
const RunNoticeAction = (props: RunNoticeActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const notice = useRunNotice();
  /** Whether the button is folded away: it has no words, or the connection is back. */
  const isGone = (): boolean =>
    notice.reason() === "restored" || (local.children == null && !notice.actionLabel());
  return (
    <span class={SLOTS.seat()} data-gone={isGone() ? "true" : undefined} inert={isGone()}>
      <ButtonRoot
        data-slot="run-notice-action"
        size="sm"
        variant="tertiary"
        onPress={notice.act}
        {...rest}
        class={composeSlotClassName(SLOTS.action, local.class)}
      >
        {local.children ?? <StatusLine words={notice.actionLabel() ?? ""} />}
      </ButtonRoot>
    </span>
  );
};

export { RunNoticeRoot, RunNoticeMark, RunNoticeText, RunNoticeAction, useRunNotice };
export type { RunNoticeReason, RunNoticeLabels, RunNoticeState, RunNoticeRootProps, RunNoticeActionProps };
