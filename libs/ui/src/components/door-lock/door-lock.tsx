// DoorLock: one round button. Hold it to unlock, tap it to lock. Spec: docs/design/specs/2026-12-24-home-components-design.md.
// - The hold, the ring and the shackle are `attachDoorLock` of `@rivetjs/cdk/door-lock`; this file is markup, words and the seconds.
// - It never talks to a lock. `value` is what is true, `asked` what was asked and is not true yet, `isUnanswered` that nothing came back.
//   The shackle lifts when the lock has answered, not when somebody presses.
import { attachDoorLock, type DoorLockController, type DoorLockFace } from "@rivetjs/cdk/door-lock";
import { deviceFace } from "@rivetjs/cdk/device";
import { batch, computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { doorLockVariants, type DoorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";

const SLOTS = doorLockVariants();

/** Every word of the lock. */
interface DoorLockLabels {
  locked: string;
  unlocked: string;
  unlocking: string;
  locking: string;
  /** Under "Locked". */
  hold: string;
  /** After one press of a key: the next one unlocks. */
  confirm: string;
  waiting: string;
  /** Under "Unlocked". */
  tap: string;
  /** Under "Unlocked" while the time runs. */
  relock: (seconds: number) => string;
  unanswered: string;
  /** Under "No answer": how the door is. */
  stillLocked: string;
  stillUnlocked: string;
  retry: string;
}

const LABELS: DoorLockLabels = {
  locked: "Locked",
  unlocked: "Unlocked",
  unlocking: "Unlocking",
  locking: "Locking",
  hold: "Hold to unlock",
  confirm: "Press again to unlock",
  waiting: "Waiting for the lock",
  tap: "Tap to lock",
  relock: (seconds) => `Locks itself in ${seconds} s. Tap to lock now`,
  unanswered: "No answer",
  stillLocked: "The door is still locked",
  stillUnlocked: "The door is still unlocked",
  retry: "Try again",
};

interface DoorLockRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** Name of the door: "Front door". */
  label: string;
  /** `true`: locked. An accessor or a two-way Signal. */
  value?: boolean | Signal<boolean> | (() => boolean);
  /** @default true */
  defaultValue?: boolean;
  /** What the lock was asked for and has not done yet. */
  asked?: boolean | (() => boolean | undefined);
  /** The lock did not answer. `value` is still what is true. */
  isUnanswered?: boolean | (() => boolean);
  /** Held long enough, tapped, or the time of `relockAfter` is over. `true`: lock it. */
  onChange?: (isLocked: boolean) => void;
  /** "Try again" was pressed. */
  onRetry?: () => void;
  /** Seconds after which an open door is locked again. The ring runs down. A lock that does it by itself needs no answer to `onChange`. */
  relockAfter?: number;
  /** How long to hold, in milliseconds. @default 700 */
  duration?: number;
  /** `sm`: beside other things. @default "md" */
  size?: DoorLockVariants["size"];
  /** Words in another language. */
  labels?: Partial<DoorLockLabels>;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  class?: string;
}

/** Keys a page that is still starting must not act on itself. */
const KEYS = "Enter Space";
const read = <T,>(value: T | (() => T) | undefined): T | undefined => (typeof value === "function" ? (value as () => T)() : value);

const DoorLockRoot = (props: DoorLockRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asked",
    "class",
    "defaultValue",
    "duration",
    "isDisabled",
    "isSilent",
    "isUnanswered",
    "label",
    "labels",
    "onChange",
    "onRetry",
    "relockAfter",
    "size",
    "value",
  ]);
  const own = signal(untrack(() => local.defaultValue ?? true));
  const isLocked = (): boolean => read(local.value as boolean | (() => boolean) | undefined) ?? own();
  const state = () => ({ value: isLocked(), asked: read(local.asked), isUnanswered: read(local.isUnanswered) });
  const answer = computed(() => deviceFace(state()));
  const face = computed((): DoorLockFace => (answer() === "asked" ? (state().asked ? "locking" : "unlocking") : isLocked() ? "locked" : "unlocked"));
  const isLost = (): boolean => answer() === "unanswered";
  const isConfirming = signal(false);
  const seconds = signal(0);
  const labels = (): DoorLockLabels => ({ ...LABELS, ...local.labels });
  const big = (): string => (isLost() ? labels().unanswered : labels()[face()]);
  const small = (): string => {
    const words = labels();
    const now = face();
    if (now === "locking" || now === "unlocking") return words.waiting;
    if (isLost() && !isConfirming()) return now === "locked" ? words.stillLocked : words.stillUnlocked;
    if (now === "locked") return isConfirming() ? words.confirm : words.hold;
    return seconds() ? words.relock(seconds()) : words.tap;
  };

  const put = (next: boolean): void => {
    const given = untrack(() => local.value);
    if (given === undefined) own.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onChange?.(next);
  };
  const button = createRef<HTMLButtonElement>();
  let lock: DoorLockController | undefined;
  /** The face the page was sent with: a change that wakes the lock is seen as a change. */
  const first = signal(untrack(face));
  const attach = (): DoorLockController | undefined =>
    untrack(() => {
      const element = button();
      if (!element) return undefined;
      return (lock ??= attachDoorLock(element, {
        face: first(),
        get duration() {
          return untrack(() => local.duration);
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onUnlock: () => put(false),
        onLock: () => put(true),
        onConfirm: (isWaiting) => isConfirming.set(isWaiting),
      }));
    });
  let timer: ReturnType<typeof setInterval> | undefined;
  let shown: DoorLockFace | undefined;
  const isRunning = untrack(() => !!local.relockAfter && face() === "unlocked");
  clientEffect(
    () => {
      const next = face();
      const element = button();
      if (!element) return;
      untrack(() => {
        attach();
        if (next === shown) return;
        shown = next;
        clearInterval(timer);
        const time = next === "unlocked" ? (local.relockAfter ?? 0) : 0;
        lock?.show(next, time * 1000);
        seconds.set(time);
        if (!time) return;
        const end = performance.now() + time * 1000;
        timer = setInterval(() => {
          // A timer may be a little early: that is not one more second.
          const left = Math.ceil((end - performance.now() - 100) / 1000);
          if (left > 0) return seconds.set(left);
          clearInterval(timer);
          batch(() => {
            seconds.set(0);
            put(true);
          });
        }, 1000);
      });
    },
    // An open door that locks itself counts from the moment it is seen.
    { when: isRunning ? "visible" : "interaction" },
  );
  onCleanup(() => {
    clearInterval(timer);
    lock?.destroy();
  });
  return (
    <div
      {...rest}
      class={composeSlotClassName(doorLockVariants({ size: local.size }).base, local.class)}
      data-face={answer()}
      data-slot="door-lock"
      data-state={face()}
    >
      <button
        ref={button}
        type="button"
        aria-label={`${local.label}: ${face() === "unlocked" ? labels().tap : isConfirming() ? labels().confirm : labels().hold}`}
        class={SLOTS.button()}
        data-door-lock=""
        data-rk={KEYS}
        data-slot="door-lock-button"
        disabled={local.isDisabled}
        onClick={(event) => attach()?.click(event)}
        onKeyDown={(event) => attach()?.key(event)}
        onKeyUp={(event) => attach()?.key(event)}
        onPointerDown={(event) => attach()?.press(event)}
      >
        <svg aria-hidden="true" class={SLOTS.ring()} viewBox="0 0 196 196">
          <circle class={SLOTS.groove()} cx="98" cy="98" r="94" />
          <circle class={SLOTS.run()} cx="98" cy="98" data-lock-ring="" r="94" />
        </svg>
        {/* The padlock of the ring: a shackle and a body that move apart, which no icon of the library does. */}
        <svg aria-hidden="true" class={SLOTS.glyph()} data-lock-glyph="" viewBox="0 0 24 24">
          <path class={SLOTS.bow()} d="M7 14V7.5a5 5 0 0 1 10 0V11" data-lock-bow="" />
          <rect class={SLOTS.body()} height="11.5" rx="3" width="17" x="3.5" y="10.5" />
        </svg>
      </button>
      <div class={SLOTS.text()}>
        <StatusLine class={SLOTS.status()} words={big()} />
        <div class={SLOTS.hint()} data-slot="door-lock-hint">
          <StatusLine words={small()} />
          {isLost() && local.onRetry ? (
            <button type="button" class={SLOTS.retry()} data-slot="door-lock-retry" onClick={() => local.onRetry?.()}>
              {labels().retry}
            </button>
          ) : null}
        </div>
        {/* A reader hears how the door is and what the next press does, not the seconds. */}
        <span role="status" class={SLOTS.live()}>
          {`${local.label}: ${big()}${isConfirming() ? `. ${labels().confirm}` : isLost() ? `. ${small()}` : ""}`}
        </span>
      </div>
    </div>
  );
};

export { DoorLockRoot };
export type { DoorLockLabels, DoorLockRootProps };
