// ClimateDial: a thermostat. Spec: docs/design/specs/2026-12-24-home-components-design.md.
// - The dial is `RadialDial`, the buttons are the ones of `NumberStepper`, the light behind them is `Veil`, the plan is
//   `@rivetjs/cdk/day-plan`. This file adds the room, the face at rest and the words; it has no gesture of its own.
// - The handle is what you ask for, the dot is what the room has, the colored marks between them are the way still to go.
// - At rest the ring is the day: 48 half hours, midnight at the bottom. Both faces have their marks at the same angles, so only their
//   length changes. The first touch only brings the dial back.
// - It never talks to a boiler. `value` is what is set, `asked` what was asked and is not set yet, `isUnanswered` that nothing came back.
import { clockText, hourOf, nextStep, plannedAt, type DayStep } from "@rivetjs/cdk/day-plan";
import { deviceFace, wantedOf } from "@rivetjs/cdk/device";
import { clamp } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import { attachRadialDial, SWEEP } from "@rivetjs/cdk/radial-dial";
import { Icon } from "@rivetjs/kit/icon";
import { batch, computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Flame, Snowflake } from "lucide";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { NumberStepperDecrementButton, NumberStepperGroup, NumberStepperIncrementButton, NumberStepperRoot } from "../number-stepper/number-stepper.tsx";
import { RadialDialRoot } from "../radial-dial/radial-dial.tsx";
import { VeilRoot } from "../veil/veil.tsx";

const SLOTS = climateDialVariants();

type ClimateMode = "heat" | "cool" | "hold";

/** Every word of the thermostat. */
interface ClimateDialLabels {
  heating: string;
  cooling: string;
  holding: string;
  /** In the dial: "Room 19.5°". */
  room: (degrees: string) => string;
  /** Under "Warming up" when nothing is known about the time. */
  goal: (degrees: string) => string;
  /** Under "Warming up": how long it takes. */
  left: (minutes: number) => string;
  hint: string;
  /** At rest: how long this holds, and what comes then. */
  until: (degrees: string, time: string) => string;
  then: (degrees: string, name: string) => string;
  /** An hour of the plan, 17.5. By default "17:30". */
  time: (hour: number) => string;
  unanswered: string;
  retry: string;
}

const LABELS: ClimateDialLabels = {
  heating: "Warming up",
  cooling: "Cooling down",
  holding: "Just right",
  room: (degrees) => `Room ${degrees}`,
  goal: (degrees) => `To ${degrees}`,
  left: (minutes) => `About ${minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`}`,
  hint: "Turn to change",
  until: (degrees, time) => `${degrees} until ${time}`,
  then: (degrees, name) => `Then ${degrees}${name ? ` ${name}` : ""}`,
  time: clockText,
  unanswered: "No answer",
  retry: "Try again",
};

type Live = number | Signal<number> | (() => number);

interface ClimateDialRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** What it is for: "Living room temperature". */
  label: string;
  /** The temperature that is set. An accessor or a two-way Signal. */
  value?: Live;
  /** @default 21 */
  defaultValue?: number;
  /** What was asked and is not set yet. */
  asked?: number | (() => number | undefined);
  /** The thermostat did not answer. `value` is still what is set. */
  isUnanswered?: boolean | (() => boolean);
  /** With every step the pointer passes. */
  onChange?: (value: number) => void;
  /** The dial has stopped, or a button was pressed. */
  onChangeEnd?: (value: number) => void;
  /** "Try again" was pressed. */
  onRetry?: () => void;
  /** The temperature of the room. Without it nothing is heated or cooled here. */
  room?: number | (() => number);
  /** Minutes until the room is there. By default the words say where it goes. */
  minutesLeft?: number | (() => number | undefined);
  /** What it does through the day. With it the ring shows the day when nobody touches it. */
  plan?: readonly DayStep[];
  /** The hour of the day, 17.5. By default the clock of the device, once the page is seen. */
  time?: number | (() => number);
  /** @default 10 */
  min?: number;
  /** @default 30 */
  max?: number;
  /** @default 0.5 */
  step?: number;
  /** Warm light rises while it heats, cool light sinks while it cools, a quiet green when it is right. @default true */
  hasVeil?: boolean;
  /** Words in another language. */
  labels?: Partial<ClimateDialLabels>;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  class?: string;
}

const HOURS = Array.from({ length: 48 }, (_, index) => index);
/** From here on nobody touches it: the day comes back. */
const REST = 1300;
/** The words wait this long after a touch: who turns at once reads one change, not two. */
const WAKE = 220;
/** This close is right. */
const RIGHT = 0.06;
/** The green slows down and stands still: at rest nothing is drawn. */
const CALM = [
  [0, 0.6],
  [2600, 0.4],
  [3600, 0.24],
  [4600, 0.12],
  [5600, 0.05],
  [6400, 0],
] as const;
const WARM = ["#ff9a3d", "#ff6a2b", "#ffc061"];
const COLD = ["#3b9cf6", "#63cdf5", "#5f86ff"];
const GREEN = ["#4fc38a", "#8fd9a8", "#5cc4b4"];

const read = <T,>(value: T | (() => T) | undefined): T | undefined => (typeof value === "function" ? (value as () => T)() : value);

const ClimateDialRoot = (props: ClimateDialRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asked",
    "class",
    "defaultValue",
    "hasVeil",
    "isDisabled",
    "isSilent",
    "isUnanswered",
    "label",
    "labels",
    "max",
    "min",
    "minutesLeft",
    "onChange",
    "onChangeEnd",
    "onRetry",
    "plan",
    "room",
    "step",
    "time",
    "value",
  ]);
  const { locale } = useLocale();
  const root = createRef<HTMLDivElement>();
  const own = signal(untrack(() => local.defaultValue ?? 21));
  const clock = signal<number | undefined>(undefined);
  const labels = (): ClimateDialLabels => ({ ...LABELS, ...local.labels });
  const min = (): number => local.min ?? 10;
  const max = (): number => local.max ?? 30;
  const step = (): number => local.step ?? 0.5;
  const state = () => ({
    value: read(local.value as number | (() => number) | undefined) ?? own(),
    asked: read(local.asked),
    isUnanswered: read(local.isUnanswered),
  });
  const wanted = computed((): number => wantedOf(state()));
  const face = computed(() => deviceFace(state()));
  const room = (): number => read(local.room) ?? wanted();
  const mode = computed((): ClimateMode => {
    const gap = wanted() - room();
    return gap > RIGHT ? "heat" : gap < -RIGHT ? "cool" : "hold";
  });
  const time = (): number | undefined => read(local.time) ?? clock();
  const plan = (): readonly DayStep[] => local.plan ?? [];
  const canRest = (): boolean => plan().length > 0 && time() !== undefined && mode() === "hold" && face() === "ok" && !local.isDisabled;
  const isResting = signal(untrack(canRest));
  /** The words follow a little later. */
  const isTold = signal(untrack(canRest));
  const degrees = (value: number, decimals = 0): string => `${value.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: 1 })}°`;

  /* Rest and wake ------------------------------------------------------------------------------- */
  let isOver = false;
  let isDown = false;
  let restTimer: ReturnType<typeof setTimeout> | undefined;
  let tellTimer: ReturnType<typeof setTimeout> | undefined;
  const settle = (after = REST): void => {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => {
      const element = untrack(root);
      if (!element || isOver || isDown || !untrack(canRest) || element.querySelector(":focus-visible, [data-radial-dial][data-active]")) return;
      clearTimeout(tellTimer);
      batch(() => {
        isResting.set(true);
        isTold.set(true);
      });
    }, after);
  };
  const wake = (): void => {
    clearTimeout(restTimer);
    if (!untrack(isResting)) return;
    isResting.set(false);
    clearTimeout(tellTimer);
    tellTimer = setTimeout(() => isTold.set(false), WAKE);
  };
  const put = (next: number): void => {
    wake();
    const given = untrack(() => local.value);
    if (given === undefined) own.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onChange?.(next);
  };
  const end = (next: number): void => {
    settle();
    local.onChangeEnd?.(next);
  };
  /** Where a finger came down on a dial at rest. */
  let first: { x: number; y: number } | undefined;

  const speed = signal(0);
  let calm: ReturnType<typeof setTimeout>[] = [];
  let last = untrack(mode);
  clientEffect(
    () => {
      const now = mode();
      const isReady = canRest();
      untrack(() => {
        if (now !== last) {
          calm.forEach(clearTimeout);
          calm = now === "hold" ? CALM.map(([after, value]) => setTimeout(() => speed.set(value), after)) : [];
          last = now;
        }
        if (isReady) return isResting() ? undefined : settle();
        wake();
        clearTimeout(tellTimer);
        isTold.set(false);
      });
    },
    { when: "interaction" },
  );
  let minutes: ReturnType<typeof setInterval> | undefined;
  const needsClock = untrack(() => local.time === undefined && plan().length > 0);
  if (needsClock)
    clientEffect(
      () => {
        untrack(() => {
          if (minutes) return;
          const look = (): void => void clock.set(hourOf(new Date()));
          batch(() => {
            look();
            if (!canRest()) return;
            isResting.set(true);
            isTold.set(true);
          });
          minutes = setInterval(look, 60_000);
        });
      },
      { when: "visible" },
    );
  onCleanup(() => {
    clearTimeout(restTimer);
    clearTimeout(tellTimer);
    clearInterval(minutes);
    calm.forEach(clearTimeout);
  });

  /* The ring ------------------------------------------------------------------------------------ */
  const angle = (value: number): number => ((clamp(value, min(), max()) - min()) / (max() - min())) * SWEEP - SWEEP / 2;
  const turns = computed(() => {
    const [at, is] = [angle(wanted()), angle(room())];
    const hand = (time() ?? 0) * 15 - 180;
    return {
      "--climate-dial-from": `${Math.min(at, is).toFixed(2)}deg`,
      "--climate-dial-to": `${Math.max(at, is).toFixed(2)}deg`,
      "--climate-dial-room": `${is.toFixed(2)}deg`,
      // The short way round from the handle to the hour.
      "--climate-dial-hand": `${(((hand - at + 900) % 360) - 180).toFixed(2)}deg`,
    };
  });
  /** What is set by hand, for the plan. Nobody sees the day while the dial turns. */
  const held = computed((): number => (isResting() ? wanted() : untrack(wanted)));
  /** One half hour: how long its mark is, how warm it is meant to be, and how far it is from the handle. */
  const hour = (index: number): Record<string, string> => {
    const now = time() ?? 0;
    const at = (2 + index * 0.5) % 24;
    const isNow = (Math.floor(now * 2) + 44) % 48 === index;
    const value = plannedAt(plan(), at + 0.25, now, held());
    const range = plan().map((step) => step.value);
    const [low, high] = [Math.min(...range, held()), Math.max(...range, held())];
    const warm = high > low ? (value - low) / (high - low) : 0.5;
    const away = (angle(held()) + SWEEP / 2) / 7.5;
    return {
      "--long": (clamp(7 + (value - low) * 3.6 + 3, 6, 34) + (isNow ? 6 : 0)).toFixed(1),
      "--warm": warm.toFixed(2),
      "--away": (Math.abs(((((index - away + 72) % 48) + 48) % 48) - 24) / 24).toFixed(2),
    };
  };
  const isNow = (index: number): boolean => time() !== undefined && (Math.floor(time()! * 2) + 44) % 48 === index;
  const isPast = (index: number): boolean => (2 + index * 0.5) % 24 < (time() ?? 0);

  /* The words ----------------------------------------------------------------------------------- */
  const upcoming = (): DayStep | undefined => nextStep(plan(), time() ?? 0);
  const head = (): string => {
    const words = labels();
    if (face() === "unanswered") return words.unanswered;
    const next = isTold() ? upcoming() : undefined;
    if (next) return words.until(degrees(wanted()), words.time(next.at));
    return mode() === "heat" ? words.heating : mode() === "cool" ? words.cooling : words.holding;
  };
  const below = (): string => {
    const words = labels();
    const next = isTold() ? upcoming() : undefined;
    if (next) return words.then(degrees(next.value), next.name ?? "");
    if (mode() === "hold") return words.hint;
    const left = read(local.minutesLeft);
    return left === undefined ? words.goal(degrees(wanted())) : words.left(left);
  };
  const inside = (): string => (local.room === undefined ? "" : isTold() ? labels().holding : labels().room(degrees(room(), 1)));
  const strength = (): number => Math.round(clamp(0.5 + Math.abs(wanted() - room()) / 10, 0, 1) * 20) / 20;

  return (
    <div
      {...rest}
      ref={root}
      role="group"
      aria-label={local.label}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-face={face()}
      data-mode={mode()}
      data-resting={isResting() ? "true" : undefined}
      data-slot="climate-dial"
      onFocusIn={(event) => {
        if ((event.target as Element).matches(":focus-visible")) wake();
      }}
      onFocusOut={() => settle()}
    >
      {local.hasVeil === false ? null : (
        <>
          <VeilRoot class={SLOTS.rise()} colors={WARM} fade="bottom" intensity={strength()} isActive={mode() === "heat"} isInteractive={false} speed={0.9} />
          <VeilRoot class={SLOTS.sink()} colors={COLD} fade="bottom" intensity={strength()} isActive={mode() === "cool"} isInteractive={false} speed={0.75} />
          <VeilRoot
            class={SLOTS.rise()}
            colors={GREEN}
            fade="bottom"
            intensity={0.62}
            isActive={mode() === "hold"}
            isInteractive={false}
            isPaused={speed() === 0}
            speed={speed() || 0.05}
          />
        </>
      )}
      <div class={SLOTS.stage()}>
        <div
          class={SLOTS.ring()}
          style={turns()}
          onPointerDownCapture={(event) => {
            isDown = true;
            first = untrack(isResting) ? { x: event.clientX, y: event.clientY } : undefined;
            wake();
          }}
          onPointerUpCapture={(event) => {
            isDown = false;
            settle();
            // The first tap only brings the dial back: it is taken from the dial before that hears of it.
            const dial = untrack(root)?.querySelector<HTMLElement>("[data-radial-dial][data-held]");
            if (first && dial && Math.hypot(event.clientX - first.x, event.clientY - first.y) < 6) attachRadialDial(dial, undefined as never).cancel();
          }}
          onPointerCancelCapture={() => {
            isDown = false;
            settle();
          }}
          onPointerEnter={(event) => {
            if (event.pointerType !== "mouse") return;
            isOver = true;
            wake();
          }}
          onPointerLeave={() => {
            isOver = false;
            settle();
          }}
        >
          <RadialDialRoot
            aria-label={local.label}
            class={SLOTS.dial()}
            color="var(--climate-dial-tone)"
            formatLabel={() => ""}
            isDisabled={local.isDisabled}
            isSilent={local.isSilent}
            max={max()}
            min={min()}
            step={step()}
            stepsPerMark={1}
            value={() => wanted()}
            valueText={(value) => degrees(value)}
            onChange={put}
            onChangeEnd={end}
          >
            <span class={SLOTS.inside()} data-slot="climate-dial-room">
              <StatusLine words={inside()} />
            </span>
          </RadialDialRoot>
          <i aria-hidden="true" class={SLOTS.dot()} data-slot="climate-dial-dot" hidden={local.room === undefined} />
          {plan().length ? (
            <div aria-hidden="true" class={SLOTS.day()} data-slot="climate-dial-day">
              {HOURS.map((index) => (
                <i
                  class={SLOTS.hour()}
                  data-now={isNow(index) ? "true" : undefined}
                  data-past={isPast(index) ? "true" : undefined}
                  style={{ "--angle": `${index * 7.5 - 150}deg`, ...hour(index) }}
                />
              ))}
              {[24, 6, 12, 18].map((at, place) => (
                <span class={SLOTS.time()} data-place={["bottom", "left", "top", "right"][place]}>
                  {String(at)}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <NumberStepperRoot
        aria-label={local.label}
        class={SLOTS.stepper()}
        isDisabled={local.isDisabled}
        maxValue={max()}
        minValue={min()}
        step={step()}
        value={wanted()}
        onChange={(next: number) => {
          put(next);
          end(next);
        }}
      >
        <NumberStepperGroup class={SLOTS.row()}>
          <NumberStepperDecrementButton class={SLOTS.button()} />
          <div class={SLOTS.text()}>
            <div class={SLOTS.status()} data-slot="climate-dial-status">
              <span aria-hidden="true" class={SLOTS.icons()} data-told={isTold() || face() === "unanswered" ? "true" : undefined}>
                <Icon icon={Flame} data-mode="heat" />
                <Icon icon={Snowflake} data-mode="cool" />
                <Icon icon={Check} data-mode="hold" />
              </span>
              <StatusLine words={head()} />
            </div>
            <div class={SLOTS.below()} data-slot="climate-dial-hint">
              {face() === "unanswered" && local.onRetry ? (
                <button type="button" class={SLOTS.retry()} data-slot="climate-dial-retry" onClick={() => local.onRetry?.()}>
                  {labels().retry}
                </button>
              ) : (
                <StatusLine words={below()} />
              )}
            </div>
            <span role="status" class={SLOTS.live()}>
              {isTold() ? "" : head()}
            </span>
          </div>
          <NumberStepperIncrementButton class={SLOTS.button()} />
        </NumberStepperGroup>
      </NumberStepperRoot>
    </div>
  );
};

export { ClimateDialRoot };
export type { ClimateDialLabels, ClimateDialRootProps, DayStep as ClimateDialStep };
