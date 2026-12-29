import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { computed, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { DeviceTileContext } from "./context.ts";
import { placesOf } from "./places.ts";
import { SLOTS } from "./slots.ts";
import { DeviceTileTimerContext } from "./timer-context.ts";
import type { DeviceTileTimerContextValue, DeviceTileTimerOptionState } from "./timer-context.ts";
import { inside } from "../../utils/inside.ts";

// Tells the build that `SLOTS` holds only our own classes. Without it tailwind-merge comes along, 9 KB.
// @rivet-class-resolvers SLOTS

/** Props of `DeviceTile.Timer`: the times to choose from, and which one is chosen. */
export interface DeviceTileTimerProps extends Omit<ElementProps<"div">, "onChange"> {
  /** What the times are for, and once one is chosen, what will happen: "Switch off after", "Switches off at 15:40". */
  label: string;
  /** The times to choose from, in minutes. */
  options: readonly number[];
  /** The chosen one, `null` for none. */
  value: number | null;
  /** Another one, or `null`: the chosen one was pressed again. */
  onChange?: (minutes: number | null) => void;
  /** How a time is written. @default "15 min", "1 hr", in the language of the page */
  optionText?: (minutes: number) => string;
  /** Language in which times are written. @default the nearest I18nProvider */
  locale?: string;
  /** Draws each time of `options`. @default a TimerOption */
  children?: (minutes: () => number) => Content;
}

/** Times after which the device switches by itself, and what will happen. */
export const DeviceTileTimer = (props: DeviceTileTimerProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "label",
    "locale",
    "onChange",
    "optionText",
    "options",
    "value",
  ]);
  const near = useLocale().locale;
  const tile = useContext(DeviceTileContext);
  /** Outside of a tile it can always be used. */
  const isDisabled = (): boolean => !!tile?.isDisabled();
  const context: DeviceTileTimerContextValue = {
    text(minutes) {
      if (local.optionText) return local.optionText(minutes);
      return writeTime(minutes, local.locale ?? near);
    },
    value: () => local.value,
    isDisabled,
    choose: (minutes) => {
      if (!untrack(isDisabled)) local.onChange?.(untrack(() => local.value) === minutes ? null : minutes);
    },
  };
  // Buttons by their place: another time changes a button, it is not made again.
  const count = computed(() => local.options.length);
  /** Draws one of the times: as the app does, or our button. */
  const option = (i: number): Content => {
    /** The time at that place, in minutes. */
    const minutes = (): number => local.options[i] ?? 0;
    return local.children ? local.children(minutes) : <DeviceTileTimerOption minutes={minutes()} />;
  };
  return (
    <div data-slot="device-tile-timer" {...rest} class={composeSlotClassName(SLOTS.timer, local.class)}>
      <TextSwapRoot animation="status" class={SLOTS.timerText()}>
        {local.label}
      </TextSwapRoot>
      <div role="group" aria-label={local.label} class={SLOTS.options()}>
        <Provider token={DeviceTileTimerContext} value={context}>
          {placesOf(count()).map((i) => option(i))}
        </Provider>
      </div>
    </div>
  );
};

/** Props of `DeviceTile.TimerOption`, the button of one time. */
export interface DeviceTileTimerOptionProps extends ElementProps<"button"> {
  /** The time it stands for, in minutes. */
  minutes: number;
  /** What stands on the button. @default the time in words */
  children?: PartChildren<DeviceTileTimerOptionState>;
}

/** The button of one time. A press on the chosen one takes the choice back. */
export const DeviceTileTimerOption = (props: DeviceTileTimerOptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "minutes", "onClick"]);
  const timer = inside(useContext(DeviceTileTimerContext), "DeviceTile.TimerOption", "DeviceTile.Timer");
  const state: DeviceTileTimerOptionState = {
    minutes: () => local.minutes,
    text: () => timer.text(local.minutes),
    isChosen: () => timer.value() === local.minutes,
    choose: () => timer.choose(untrack(() => local.minutes)),
    defaultChildren: () => <>{timer.text(local.minutes)}</>,
  };
  return (
    <button
      type="button"
      data-slot="device-tile-timer-option"
      {...rest}
      aria-pressed={state.isChosen()}
      class={composeSlotClassName(SLOTS.option, local.class)}
      disabled={timer.isDisabled() || !!local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.choose();
      }}
    >
      {local.children === undefined ? timer.text(local.minutes) : renderChildren(local.children, state)}
    </button>
  );
};

/** Writes a time in the language of the page: whole and half hours as hours, all others as minutes. */
const writeTime = (minutes: number, locale: string): string => {
  const isHours = minutes >= 60 && minutes % 30 === 0;
  const unit = isHours ? "hour" : "minute";
  const format = cachedIntl(Intl.NumberFormat, locale, { style: "unit", unit, unitDisplay: "short" });
  return format.format(isHours ? minutes / 60 : minutes);
};
