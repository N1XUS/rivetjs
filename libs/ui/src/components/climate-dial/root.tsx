import type { DayStep } from "@rivetjs/cdk/day-plan";
import { clamp } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { readGiven } from "../../utils/given.ts";
import { hasLiveProp, renderChildren, splitLive } from "../../utils/live.tsx";
import { createClock } from "./clock.ts";
import { ClimateDialContext } from "./context.ts";
import type { ClimateDialContextValue, ClimateDialState } from "./context.ts";
import { createDayMarks, createTurns } from "./day-marks.ts";
import { ClimateDialDial } from "./dial.tsx";
import { createLightState } from "./light-state.ts";
import { ClimateDialLight } from "./light.tsx";
import { createRest } from "./rest.ts";
import { createRingHand } from "./ring-hand.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { ClimateDialRootProps } from "./root-props.ts";
import { ClimateDialSpoken } from "./spoken.tsx";
import { ClimateDialStepper } from "./stepper.tsx";
import { createTemperature } from "./temperature.ts";
import { createWords } from "./words.ts";

const SLOTS = climateDialVariants();
/** Somebody uses the keys, or the dial still turns. */
const AT_WORK = ":focus-visible, [data-radial-dial][data-active]";

/** A thermostat. It never talks to a boiler: `value` is what is set, `asked` what is not set yet. */
export const ClimateDialRoot = (props: ClimateDialRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const { locale } = useLocale();
  const root = createRef<HTMLDivElement>();
  const temperature = createTemperature(local);
  const { face, max, min, mode, step, wanted } = temperature;

  const clock = createClock();
  /** The hour of the app, or of the device once its clock runs. */
  const time = (): number | undefined => readGiven(local.time) ?? clock.hour();
  /** What it does through the day, empty without a plan. */
  const plan = (): readonly DayStep[] => local.plan ?? [];

  /** The ring may show the day: there is a plan, and the room is right. */
  const canRest = (): boolean =>
    plan().length > 0 && time() !== undefined && mode() === "hold" && face() === "ok" && !local.isDisabled;
  const resting = createRest({
    canRest,
    isBusy() {
      const element = untrack(root);
      return !element || hand.isThere() || !!element.querySelector(AT_WORK);
    },
  });
  const hand = createRingHand(root, resting);
  const light = createLightState(temperature);
  const words = createWords(local, { temperature, locale, plan, time, isTold: resting.isTold });

  /** Takes over a step of the dial or of a button and tells the app. */
  const change = (next: number): void => {
    resting.wake();
    temperature.store(next);
    local.onChange?.(next);
  };
  /** Tells the app that the hand has let go of the value. */
  const finish = (next: number): void => {
    resting.settle();
    local.onChangeEnd?.(next);
  };
  /** Asks for a temperature from code, inside the limits. */
  const set = (next: number): void => {
    if (untrack(() => local.isDisabled)) return;
    const value = clamp(next, untrack(min), untrack(max));
    if (value === untrack(wanted)) return;
    change(value);
    finish(value);
  };

  clientEffect(
    () => {
      const now = mode();
      const isReady = canRest();
      untrack(() => {
        light.follow(now);
        if (!isReady) resting.leave();
        else if (!resting.isResting()) resting.settle();
      });
    },
    { when: "interaction" },
  );
  // A plan that comes later needs the clock too.
  const needsClock = untrack(
    () => local.time === undefined && (plan().length > 0 || hasLiveProp(props, ["plan"])),
  );
  if (needsClock)
    clientEffect(
      () => {
        if (plan().length) untrack(() => clock.start(resting.showDay));
      },
      { when: "visible" },
    );
  onCleanup(() => {
    resting.destroy();
    clock.destroy();
    light.destroy();
  });

  const climate: ClimateDialState = {
    wanted,
    room: () => readGiven(local.room),
    mode,
    minutesLeft: () => readGiven(local.minutesLeft),
    nextStep: () => (time() === undefined ? undefined : words.upcoming()),
    isResting: resting.isResting,
    asked: () => readGiven(local.asked),
    isUnanswered: () => face() === "unanswered",
    status: words.status,
    hint: words.hint,
    format: words.degrees,
    set,
    step: (by) => set(temperature.stepsAway(by)),
    retry() {
      if (!untrack(() => local.isDisabled)) local.onRetry?.();
    },
  };
  const context: ClimateDialContextValue = {
    climate,
    props: local,
    labels: words.labels,
    range: () => ({ min: min(), max: max(), step: step() }),
    isTold: resting.isTold,
    inside: words.inside,
    formatNumber: words.formatNumber,
    turns: createTurns({ temperature, time }),
    day: createDayMarks({ temperature, plan, time, isResting: resting.isResting }),
    light,
    change,
    finish,
    hand,
    hasOwnLayout: () => local.children !== undefined,
  };
  /** Our parts, or the layout of the app. Called inside the Provider. */
  const content = (): Content =>
    local.children === undefined ? (
      <>
        {local.hasVeil === false ? null : <ClimateDialLight />}
        <ClimateDialDial />
        <ClimateDialStepper />
      </>
    ) : (
      <>
        {renderChildren(local.children, climate)}
        <ClimateDialSpoken />
      </>
    );
  return (
    <div
      role="group"
      aria-label={local.label}
      data-slot="climate-dial"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-face={face()}
      data-mode={mode()}
      data-resting={resting.isResting() ? "true" : undefined}
      onFocusIn={(event) => {
        if (appFirst(local.onFocusIn, event) && (event.target as Element).matches(":focus-visible"))
          resting.wake();
      }}
      onFocusOut={(event) => {
        if (appFirst(local.onFocusOut, event)) resting.settle();
      }}
    >
      <Provider token={ClimateDialContext} value={context}>
        {content()}
      </Provider>
    </div>
  );
};
