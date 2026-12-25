// MorphButton: a button that becomes its own progress, then a tick, then a card. Spec:
// docs/design/specs/2026-12-24-morph-button-design.md.
// - Behaviour is `attachMorphButton` of `@rivetjs/cdk/morph-button`; this file is markup, names, what is announced and the promise.
// - One shape, two looks. `bar`: a picture or a known progress, a bar, and it closes to a circle with the tick. `word`: neither, the
//   word changes and the line of the loader draws the tick.
// - Every status is CSS on `data-status`, so the server prints any of them complete. After the first change the cdk owns
//   `data-status`, the word in `__words`, the amount and the line of the loader; the server renders them from the first value.
// - The button is the cdk Button: of two quick taps on two buttons Safari sends the first one no `click`, cdk press sends it itself.
import { Button } from "@rivetjs/cdk/button";
import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachMorphButton, LOADER_CHECK, LOADER_REST } from "@rivetjs/cdk/morph-button";
import type { MorphButtonController, MorphButtonStatus } from "@rivetjs/cdk/morph-button";
import type { TextAnimation, TextAnimationName } from "@rivetjs/cdk/text-transition";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import { createId } from "@rivetjs/runtime/id";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, RotateCcw } from "lucide";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import type { MorphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";

const SLOTS = morphButtonVariants();

/** The tick can be looked at this long before the card opens, in ms. */
const UNTIL_CARD = 950;
/** The same, before the button comes back. */
const UNTIL_BUTTON = 1700;

const MorphButtonContext = createContext<{ change?: (status: MorphButtonStatus) => void }>({});

/* -------------------------------------------------------------------------------------------------
 * MorphButton Root
 * -----------------------------------------------------------------------------------------------*/
interface MorphButtonRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** The word on the button. */
  children?: Content;
  class?: string;
  icon?: Content;
  /** A picture that goes along, into the progress and on into the card: its address, or your own element. */
  thumbnail?: string | Content;
  /** Renders what the button turns into at the end. Without it the button comes back. */
  card?: () => Content;
  /** What the button shows (controlled). */
  status?: MorphButtonStatus | Signal<MorphButtonStatus> | (() => MorphButtonStatus);
  /** @default "idle" */
  defaultStatus?: MorphButtonStatus;
  onStatusChange?: (status: MorphButtonStatus) => void;
  /**
   * How much is done, `0` to `100`. Left out, a picture gets a bar that only says that something happens; without a picture the word
   * changes and a loader turns.
   */
  progress?: number;
  /** @default "Working" */
  pendingLabel?: string;
  /** Shown without a picture, and always read out. @default "Done" */
  doneLabel?: string;
  /** On the button after a failure. @default "Try again" */
  failedLabel?: string;
  /** Read out when the card opens, and its name. @default doneLabel */
  cardLabel?: string;
  /** Why it failed, for people: a text, or a function of what the promise was rejected with. */
  error?: string | ((error: unknown) => string);
  /** Where that text goes: under the button, or beside its end while there is room. @default "bottom" */
  errorSide?: "bottom" | "end";
  /**
   * How words change: a preset of TextSwap or a recipe, such as `sharedLetters` of `@rivetjs/cdk/text-transition` (equal letters travel
   * to their new places). By default letters hand over to letters.
   */
  textAnimation?: TextAnimationName | TextAnimation;
  /**
   * The button was pressed. Return a promise and the button does the rest: progress until it settles, then the tick, then the card, or
   * the button again. Rejected, it says so and the next press calls this again.
   */
  onPress?: () => unknown;
  isDisabled?: boolean;
  /** The edge of the button that stays where it is while it grows. @default "center" */
  align?: MorphButtonVariants["align"];
  /** Where a card has room: above, below, or both. @default "center" */
  side?: MorphButtonVariants["side"];
}

const KEYS = [
  "align",
  "card",
  "cardLabel",
  "children",
  "class",
  "defaultStatus",
  "doneLabel",
  "error",
  "errorSide",
  "failedLabel",
  "icon",
  "isDisabled",
  "onPress",
  "onStatusChange",
  "pendingLabel",
  "progress",
  "side",
  "status",
  "textAnimation",
  "thumbnail",
] as const;

const shareOf = (progress: number | undefined): number => Math.min(100, Math.max(0, progress ?? 0));

const isPromise = (value: unknown): value is PromiseLike<unknown> => typeof (value as { then?: unknown } | undefined)?.then === "function";

const MorphButtonRoot = (props: MorphButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, KEYS);
  const given = accessorIfLive(local, "status") as MorphButtonRootProps["status"];
  const state = controllable<MorphButtonStatus>(given, local.defaultStatus ?? "idle", (status: MorphButtonStatus) => local.onStatusChange?.(status));
  const first = untrack(state.value);
  const hasPhoto = untrack(() => local.thumbnail !== undefined);
  const isBar = hasPhoto || untrack(() => local.progress !== undefined);
  const firstShare = untrack(() => local.progress);
  const errorId = createId();
  const root = createRef<HTMLDivElement>();

  const wordOf = (status: MorphButtonStatus): string => {
    if (status === "pending") return local.pendingLabel ?? "Working";
    if (status === "failed") return local.failedLabel ?? "Try again";
    if (status === "done") return local.doneLabel ?? "Done";
    return status === "card" ? (local.cardLabel ?? local.doneLabel ?? "Done") : "";
  };
  /** What the promise was rejected with. */
  let reason: unknown;
  const why = (): string => {
    const { error } = local;
    return (typeof error === "function" ? error(reason) : error) ?? "";
  };
  /** Stays after the failure is over: the text is still leaving then. */
  const failure = signal(first === "failed" ? untrack(why) : "");

  let morph: MorphButtonController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** Every press has its number: an answer to an earlier one is thrown away. */
  let job = 0;
  /** The press whose answer came: the button goes on by itself. */
  let settled = -1;

  const change = (status: MorphButtonStatus): void => {
    if (status === "idle") {
      job++;
      clearTimeout(timer);
    }
    setControlledValue(state, status);
  };
  const attach = (): MorphButtonController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (morph ??= attachMorphButton(element, {
        get align() {
          return untrack(() => local.align);
        },
        get side() {
          return untrack(() => local.side);
        },
        get errorSide() {
          return untrack(() => local.errorSide);
        },
        get textAnimation() {
          return untrack(() => local.textAnimation);
        },
        onStatusChange: (next) => {
          change(next);
          return untrack(() => controlledValue(state)) === next;
        },
      }));
    });
  const show = (status: MorphButtonStatus): void => {
    const until = attach()?.go(status) ?? 0;
    if (status !== "done" || settled !== job) return;
    const own = job;
    const hasCard = untrack(() => local.card) !== undefined;
    clearTimeout(timer);
    timer = setTimeout(
      () => {
        if (own === job) change(hasCard ? "card" : "idle");
      },
      until + (hasCard ? UNTIL_CARD : UNTIL_BUTTON),
    );
  };
  const press = (): void => {
    const status = untrack(() => controlledValue(state));
    if ((status !== "idle" && status !== "failed") || untrack(() => local.isDisabled)) return;
    const answer = local.onPress?.();
    if (!isPromise(answer)) return;
    const own = ++job;
    clearTimeout(timer);
    change("pending");
    answer.then(
      () => {
        if (own !== job) return;
        settled = own;
        change("done");
      },
      (error: unknown) => {
        if (own !== job) return;
        reason = error;
        change("failed");
      },
    );
  };
  clientEffect(
    () => {
      const status = state.value();
      const share = local.progress;
      // A label that changes while it is shown.
      wordOf(status);
      const text = status === "failed" ? why() : undefined;
      untrack(() => {
        if (text !== undefined) failure.set(text);
        const self = attach();
        if (isBar) self?.progress(share);
        // Once the texts are in the page.
        queueMicrotask(() => {
          if (untrack(state.value) === status) show(status);
        });
      });
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    job++;
    clearTimeout(timer);
    morph?.destroy();
  });
  const isIdle = (): boolean => state.value() === "idle";
  const isWaiting = (): boolean => state.value() === "pending" || state.value() === "done";

  return (
    <div
      {...rest}
      ref={root}
      class={morphButtonVariants({ align: local.align, side: local.side }).base({ class: local.class })}
      data-morph-button=""
      data-slot="morph-button"
      data-status={first}
      data-look={isBar ? "bar" : "word"}
      data-icon={local.icon === undefined ? undefined : ""}
      data-photo={hasPhoto ? "" : undefined}
      data-error-side={untrack(() => local.errorSide) ?? "bottom"}
      onPointerDown={(event) => attach()?.press(event)}
      onKeyDown={(event) => attach()?.key(event)}
    >
      <div class={SLOTS.place()} data-morph-place="">
        <div class={SLOTS.reason()}>
          <span class={SLOTS.size()} data-size="failed" aria-hidden="true">
            {wordOf("failed")}
          </span>
          <p id={errorId} class={SLOTS.error()} data-slot="morph-button-error" data-morph-error="">
            {failure()}
          </p>
        </div>
        <div class={SLOTS.shape()} data-slot="morph-button-shape" data-morph-shape="" onClick={() => untrack(state.value) === "failed" && press()}>
          <span
            class={SLOTS.size()}
            data-size="pending"
            data-morph-size="pending"
            data-known={local.progress === undefined ? undefined : ""}
            aria-hidden="true"
          >
            {wordOf("pending")}
          </span>
          <span class={SLOTS.size()} data-size="failed" data-morph-size="failed" aria-hidden="true">
            {wordOf("failed")}
          </span>
          <span class={SLOTS.size()} data-size="done" data-morph-size="done" aria-hidden="true">
            {wordOf("done")}
          </span>
          <div class={SLOTS.words()} data-morph-words="" aria-hidden="true">
            <span class={SLOTS.word()} data-morph-word="">
              {first === "card" || (first === "done" && isBar) ? "" : untrack(() => wordOf(first))}
            </span>
          </div>
          {isBar || local.icon !== undefined ? (
            <span class={SLOTS.retry()} data-morph-retry="">
              <Icon icon={RotateCcw} />
            </span>
          ) : null}
          {isBar ? (
            <>
              <span
                class={SLOTS.bar()}
                data-morph-bar=""
                data-unknown={firstShare === undefined ? "" : undefined}
                role="progressbar"
                aria-label={wordOf("pending")}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={local.progress === undefined ? undefined : Math.round(shareOf(local.progress))}
              >
                <span class={SLOTS.fill()} style={{ "--morph-button-progress": shareOf(firstShare) / 100 }} data-morph-fill="" />
              </span>
              <span class={SLOTS.amount()} data-morph-amount="" dir="ltr" aria-hidden="true">
                {firstShare === undefined ? "" : `${Math.round(shareOf(firstShare))}%`}
              </span>
              {hasPhoto ? (
                <span class={SLOTS.thumbnail()} data-slot="morph-button-thumbnail" data-morph-photo="">
                  {typeof local.thumbnail === "string" ? <img src={local.thumbnail} alt="" /> : (local.thumbnail as Content)}
                </span>
              ) : null}
              <span class={SLOTS.disc()} data-morph-disc="">
                <Icon icon={Check} />
              </span>
            </>
          ) : (
            <svg
              class={SLOTS.loader()}
              data-morph-loader=""
              data-loader-line={first === "pending" ? "spin" : first === "done" ? "check" : undefined}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              {first === "done" ? <path d={LOADER_CHECK} /> : <path {...LOADER_REST} />}
            </svg>
          )}
          <div class={SLOTS.card()} data-slot="morph-button-card" data-morph-card="" role="group" aria-label={wordOf("card")} tabIndex={-1}>
            {hasPhoto ? <span class={SLOTS.room()} data-morph-room="" aria-hidden="true" /> : null}
            <Provider token={MorphButtonContext} value={{ change }}>
              {local.card?.()}
            </Provider>
          </div>
        </div>
      </div>
      <Button
        class={SLOTS.idle()}
        data-slot="morph-button-idle"
        data-morph-press=""
        isDisabled={local.isDisabled && !isWaiting()}
        aria-disabled={isWaiting() ? "true" : undefined}
        aria-label={isIdle() ? undefined : wordOf(state.value())}
        aria-describedby={state.value() === "failed" && failure() ? errorId : undefined}
        onPress={press}
      >
        {local.icon !== undefined ? (
          <span class={SLOTS.icon()} data-morph-icon="">
            {local.icon}
          </span>
        ) : null}
        <span class={SLOTS.label()} data-morph-label="">
          {local.children}
        </span>
      </Button>
      <span class={SLOTS.status()} role="status">
        {state.value() === "failed" ? failure() || wordOf("failed") : wordOf(state.value())}
      </span>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * MorphButton Item
 * -----------------------------------------------------------------------------------------------*/
interface MorphButtonItemProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  class?: string;
  children?: Content;
}

/** A part of the card that arrives on its own, one after the other. Without any the children of the card do. */
const MorphButtonItem = (props: MorphButtonItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.item, local.class)} data-slot="morph-button-item" data-morph-item="">
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * MorphButton Close
 * -----------------------------------------------------------------------------------------------*/
interface MorphButtonCloseProps extends ButtonRootProps {}

/** A Button in the card that brings the first button back. */
const MorphButtonClose = (props: MorphButtonCloseProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["onPress"]);
  const context = useContext(MorphButtonContext);
  return (
    <ButtonRoot
      variant="tertiary"
      {...rest}
      onPress={(event) => {
        local.onPress?.(event);
        context.change?.("idle");
      }}
    />
  );
};

export { MorphButtonRoot, MorphButtonItem, MorphButtonClose };
export type { MorphButtonRootProps, MorphButtonItemProps, MorphButtonCloseProps, MorphButtonStatus };
