// SensorTile: a sensor and its last day on a small tile, read with a finger, several at the same moment; water on the floor brings it forward.
// Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - Behaviour is `attachSensorTile` of `@rivetjs/cdk/sensor-tile`; this file is markup, words and the state of the one action.
// - The server draws the whole tile, also one with an alarm. Until the first touch there is no script.
import { hourMarks, hourText, timeText } from "@rivetjs/cdk/day-axis";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { setText } from "@rivetjs/cdk/gestures";
import { resumedId } from "@rivetjs/cdk/id";
import {
  attachSensorTile,
  createSensorTime,
  SENSOR_BOX,
  sensorCurve,
  sensorIsOn,
  sensorLimit,
  sensorMarkHeight,
  sensorMarks,
  type SensorCurve,
  type SensorEvent,
  type SensorHistory,
  type SensorLevel,
  type SensorLimit,
  type SensorTileController,
  type SensorTime,
  type SensorWords,
} from "@rivetjs/cdk/sensor-tile";
import { swapText } from "@rivetjs/cdk/text-transition";
import { computed, createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { createAnswer } from "../../utils/answer.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = sensorTileVariants();
const DAY = 86_400_000;

/* -------------------------------------------------------------------------------------------------
 * SensorTile Group
 * -----------------------------------------------------------------------------------------------*/
interface SensorTileGroupProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** The moment the tiles end at, in milliseconds since 1970. */
  now: number;
  /** How far they go back, in milliseconds. @default 24 hours */
  span?: number;
  /** Where the home is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** `SensorTile`s, as direct children. */
  children?: Content;
  class?: string;
}

interface SensorGroup {
  now: number;
  span?: number;
  timeZone?: string;
  time: SensorTime;
  isReading: () => boolean;
}
const GroupContext = createContext<SensorGroup | null>(null);

const SensorTileGroup = (props: SensorTileGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "now", "span", "timeZone"]);
  const isReading = signal(false);
  const time = createSensorTime((next) => isReading.set(next));
  onCleanup(() => time.destroy());
  const group: SensorGroup = {
    get now() {
      return local.now;
    },
    get span() {
      return local.span;
    },
    get timeZone() {
      return local.timeZone;
    },
    time,
    isReading: () => isReading(),
  };
  return (
    <Provider token={GroupContext} value={group}>
      <div role="group" {...rest} class={composeSlotClassName(SLOTS.group, local.class)} data-sensor-group="" data-slot="sensor-tile-group">
        {local.children}
      </div>
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SensorTile Root
 * -----------------------------------------------------------------------------------------------*/
interface SensorAlarm {
  /** In place of the value: "Water!". */
  title: string;
  /** Under it: "On the floor since 15:10". */
  text?: string;
  /** Water rises in the tile. @default "other" */
  kind?: "water" | "other";
  /** The one thing to do: "Close the valve". Without it there is no button. */
  action?: string;
  /** Somebody asked for it already: here or on another phone. */
  isAsked?: boolean;
  /** It was asked and nothing came back. */
  isUnanswered?: boolean;
  /** The danger is over, the tile still says so: the water sinks and the button goes. */
  isOver?: boolean;
}

interface SensorTileLabels {
  /** At rest: the worst moment. */
  worst: (value: string, time: string) => string;
  /** At rest, when no limit was crossed. */
  fine: string;
  on: string;
  off: string;
  /** At rest: when it was last on. */
  last: (time: string) => string;
  /** At rest: it was never on. */
  never: string;
  /** The sensor said nothing at that moment. */
  unknown: string;
  /** Name of the control that reads the history. */
  history: (name: string) => string;
  /** For a screen reader: a value and its time. */
  reading: (value: string, time: string) => string;
  /** The action was asked. */
  asked: string;
  /** Nothing came back. */
  unanswered: string;
  retry: string;
}

const LABELS: SensorTileLabels = {
  worst: (value, time) => `${value} at ${time}`,
  fine: "Fine all day",
  on: "On",
  off: "Off",
  last: (time) => `Last at ${time}`,
  never: "Nothing all day",
  unknown: "No data",
  history: (name) => `${name}, history`,
  reading: (value, time) => `${value}, ${time}`,
  asked: "Asked, no answer yet",
  unanswered: "No answer",
  retry: "Try again",
};

interface SensorTileRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** Where or what it is: "Bedroom". */
  name: string;
  /** Its values: points in the order of time, or a function that knows the value of any moment. */
  history?: SensorHistory;
  /** Instead of `history`, for something that is on or off: from when to when it was on. */
  events?: readonly SensorEvent[];
  /** What it says now, when it is newer than the history. */
  value?: number | boolean;
  /** The moment the tile ends at, in milliseconds since 1970. @default the one of the group */
  now?: number;
  /** How far it goes back, in milliseconds. @default 24 hours */
  span?: number;
  /** Where the home is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** Lowest and highest value of the picture. @default what the values need */
  range?: readonly [low: number, high: number];
  /** The pale band behind the line. */
  comfort?: readonly [low: number, high: number];
  /** From where on a value is a warning or a danger, on which side, and its words. */
  limits?: readonly SensorLimit[];
  /** How a number is written: `{ style: "unit", unit: "celsius" }`. */
  formatOptions?: Intl.NumberFormatOptions;
  /** Or your own words for a value. */
  valueText?: (value: number | boolean) => string;
  /** Under the value, at rest. @default the worst moment, or when it was last on */
  note?: string;
  /** Something is wrong: the tile comes forward. */
  alarm?: SensorAlarm;
  /** The button of the alarm. While a promise is open the tile says it was asked; if it fails, that nobody answered. */
  onAlarmAction?: () => unknown;
  /** The moment somebody reads on this tile, `null` when it is now again. */
  onScrub?: (at: number | null) => void;
  /** Language of numbers and times. @default the nearest I18nProvider */
  locale?: string;
  labels?: Partial<SensorTileLabels>;
  class?: string;
}

const SensorTileRoot = (props: SensorTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "alarm",
    "class",
    "comfort",
    "events",
    "formatOptions",
    "history",
    "labels",
    "limits",
    "locale",
    "name",
    "note",
    "now",
    "onAlarmAction",
    "onScrub",
    "range",
    "span",
    "timeZone",
    "value",
    "valueText",
  ]);
  const group = useContext(GroupContext);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const button = createRef<HTMLSpanElement>();
  const ink = resumedId();
  const words = <K extends keyof SensorTileLabels>(key: K): SensorTileLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const zone = (): string => local.timeZone ?? group?.timeZone ?? "UTC";
  const now = (): number => local.now ?? group?.now ?? 0;
  const span = (): number => local.span ?? group?.span ?? DAY;
  const from = (): number => now() - span();
  const momentOf = (share: number): number => from() + span() * share;
  const timeOf = (at: number): string => timeText(at, locale(), zone());

  const curve = computed((): SensorCurve | undefined => {
    const { history, comfort, limits, range } = local;
    return history ? sensorCurve({ history, comfort, limits, range, from: from(), to: now() }) : undefined;
  });
  const heights = computed((): number[] => sensorMarks(local.events ?? [], from(), now()).map(sensorMarkHeight));

  const say = (value: number | boolean | undefined): string => {
    if (value === undefined) return words("unknown");
    if (local.valueText) return local.valueText(value);
    if (typeof value === "boolean") return words(value ? "on" : "off");
    return cachedIntl(Intl.NumberFormat, locale(), local.formatOptions ?? { maximumFractionDigits: 1 }).format(value);
  };
  const valueAt = (share: number): number | boolean | undefined =>
    local.history ? curve()!.value(share) : sensorIsOn(local.events ?? [], momentOf(share), span() / 240);
  const levelOf = (value: number | boolean | undefined): SensorLimit | undefined => (typeof value === "number" ? sensorLimit(value, local.limits) : undefined);
  const latest = (): number | boolean | undefined => local.value ?? (local.history ? curve()!.value(1) : sensorIsOn(local.events ?? [], now()));

  /** What became of the last press on the button. */
  const answer = createAnswer<true>();
  const alarm = (): SensorAlarm | undefined => local.alarm;
  const isAsked = (): boolean => !alarm()?.isOver && !!(alarm()?.isAsked || answer.asked());
  const isUnanswered = (): boolean => !alarm()?.isOver && !isAsked() && !!(alarm()?.isUnanswered || answer.isUnanswered());
  const act = (): void => {
    if (!isAsked()) answer.wait(true, local.onAlarmAction?.());
  };

  const calmNote = (): { note: string; noteLevel?: SensorLevel } => {
    if (local.note !== undefined) return { note: local.note };
    const worst = curve()?.worst;
    if (worst) return { note: words("worst")(say(worst.value), timeOf(worst.at)), noteLevel: worst.limit.level };
    if (local.history) return { note: local.limits?.length ? words("fine") : "" };
    const last = (local.events ?? []).reduce<number | undefined>(
      (at, event) => (event.from <= now() && event.from >= (at ?? from()) ? event.from : at),
      undefined,
    );
    return { note: last === undefined ? words("never") : words("last")(timeOf(last)) };
  };
  const atRest = (): SensorWords & { text: string } => {
    const danger = alarm();
    const value = latest();
    const said = say(value);
    const text = words("reading")(said, timeOf(now()));
    if (!danger) return { value: said, level: levelOf(value)?.level, ...calmNote(), text };
    const note = isAsked() ? words("asked") : isUnanswered() ? words("unanswered") : (danger.text ?? "");
    return { value: danger.title, note, noteLevel: isUnanswered() ? "danger" : undefined, text };
  };
  const atShare = (share: number): SensorWords & { text: string } => {
    const value = valueAt(share);
    const limit = levelOf(value);
    const time = timeOf(momentOf(share));
    const note = limit?.text ? `${time}, ${limit.text}` : time;
    return { value: say(value), note, level: limit?.level, noteLevel: limit?.level, text: words("reading")(say(value), note) };
  };
  /** The button fades with the words it had. */
  let label = "";
  const action = (): string => (label = (isUnanswered() ? words("retry") : alarm()?.action) ?? label);
  const isFlooded = (): boolean => alarm()?.kind === "water" && !alarm()!.isOver;

  const own = group ? undefined : createSensorTime();
  let tile: SensorTileController | undefined;
  const attach = (): SensorTileController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (tile ??= attachSensorTile(element, {
        time: (group?.time ?? own)!,
        y: local.history ? (share) => untrack(() => curve()?.y(share)) : undefined,
        get marks() {
          return local.history ? undefined : untrack(heights);
        },
        get isRaised() {
          return untrack(() => !!alarm());
        },
        get isFlooded() {
          return untrack(isFlooded);
        },
        words: (share) => untrack(() => atShare(share)),
        rest: () => untrack(atRest),
        onScrub: (share) => untrack(() => local.onScrub?.(share === null ? null : momentOf(share))),
      }));
    });
  const frame = (): unknown[] => [curve(), local.history ? 0 : heights(), JSON.stringify(atRest()), !!alarm(), isFlooded()];
  let shown = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      // The next alarm starts without the answer to this one.
      if (!alarm()) untrack(() => answer.clear());
      if (group?.isReading()) attach();
      if (next.some((value, i) => value !== shown[i])) attach()?.refresh();
      shown = next;
    },
    { when: "interaction" },
  );
  /** Words that nobody has seen yet are there at once: the button comes with them. */
  let isLabelSeen = untrack(() => !!alarm());
  clientEffect(
    () => {
      const next = action();
      const element = button();
      if (element) isLabelSeen ? swapText(element, next, { animation: "status" }) : setText(element, next);
      isLabelSeen = !!alarm();
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    tile?.destroy();
    own?.destroy();
  });

  // What the cdk writes from here on. Read before anything is bound: an alarm that wakes a cold tile has to find it without one.
  const first = untrack(() => ({ ...atRest(), isRaised: !!alarm(), isFlooded: isFlooded() }));
  const height = untrack(() => curve()?.y(1));
  const hours = (): { text: string; share: number }[] =>
    hourMarks(from(), now(), { every: Math.max(1, Math.round(span() / 4 / 3_600_000)), timeZone: zone() })
      // The ones at the edges would be cut.
      .filter(({ share }) => share > 0.1 && share < 0.92)
      .map(({ at, share }) => ({ text: hourText(at, locale(), zone()), share }));
  const wave = "M0 12V6C60 -2 120 -2 180 6S300 14 360 6S480 -2 540 6S660 14 720 6V12Z";

  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-alarm={alarm() ? (alarm()!.isOver ? "over" : "on") : undefined}
      data-flooded={first.isFlooded ? "" : undefined}
      data-level={first.level}
      data-raised={first.isRaised ? "" : undefined}
      data-sensor-tile=""
      data-slot="sensor-tile"
      onPointerDown={(event) => attach()?.press(event)}
    >
      <span aria-hidden="true" class={SLOTS.back()} />
      <div aria-hidden="true" class={SLOTS.plot()} data-sensor-plot="">
        {curve()?.band ? <span class={SLOTS.band()} style={{ top: `${curve()!.band!.top * 100}%`, height: `${curve()!.band!.height * 100}%` }} /> : null}
        {untrack(() => local.history) ? (
          <>
            <svg class={SLOTS.line()} data-sensor-line="" preserveAspectRatio="none" viewBox={`0 0 ${SENSOR_BOX.width} ${SENSOR_BOX.height}`}>
              <defs>
                <linearGradient gradientUnits="userSpaceOnUse" id={ink} x1="0" x2="0" y1={SENSOR_BOX.height} y2="0">
                  {(curve()?.stops ?? []).map((stop) => (
                    <stop class={SLOTS.stop()} data-level={stop.level} offset={stop.offset} />
                  ))}
                </linearGradient>
              </defs>
              <path d={curve()?.path} stroke={`url(#${ink})`} />
            </svg>
            <span class={SLOTS.window()} data-sensor-window="">
              <span class={SLOTS.copy()} />
            </span>
          </>
        ) : (
          <span class={SLOTS.marks()} data-sensor-marks="">
            {heights().map((tall) => (
              <i class={SLOTS.mark()} data-on={tall > 5 ? "" : undefined} style={{ height: `${tall}px` }} />
            ))}
          </span>
        )}
        <span
          class={SLOTS.dot()}
          data-sensor-dot=""
          style={{
            transform: `translate3d(100%, ${(local.history ? (height ?? 0) : 1) * 100}%, 0)`,
            opacity: local.history && height === undefined ? 0 : 1,
          }}
        />
      </div>
      <span aria-hidden="true" class={SLOTS.hours()} data-long={hours().some(({ text }) => text.length > 2) ? "" : undefined} data-sensor-hours="">
        {hours().map((hour) => (
          <span class={SLOTS.hour()} style={{ left: `max(${hour.share * 100}%, 1.7em)` }}>
            {hour.text}
          </span>
        ))}
      </span>
      <span aria-hidden="true" class={SLOTS.pool()} data-sensor-pool="">
        <span class={SLOTS.water()} data-sensor-water="" style={{ transform: `translateY(${first.isFlooded ? 0 : 100}%)` }}>
          <svg class={SLOTS.wave()} data-sensor-wave="" preserveAspectRatio="none" viewBox="0 0 720 12">
            <path d={wave} />
          </svg>
          <svg class={SLOTS.wave()} data-sensor-wave="" preserveAspectRatio="none" viewBox="0 0 720 12">
            <path d={wave} />
          </svg>
        </span>
      </span>
      <span class={SLOTS.name()} data-sensor-name="">
        {local.name}
      </span>
      <span class={SLOTS.value()} data-sensor-value="">
        {first.value}
      </span>
      <span class={SLOTS.note()} data-level={first.noteLevel} data-sensor-note="">
        {first.note}
      </span>
      <button
        type="button"
        class={SLOTS.action()}
        aria-disabled={isAsked() ? "true" : undefined}
        data-sensor-action=""
        data-state={isAsked() ? "asked" : isUnanswered() ? "unanswered" : undefined}
        inert={!alarm()?.action || alarm()!.isOver}
        onClick={act}
      >
        <span ref={button}>{untrack(action)}</span>
      </button>
      <span class={SLOTS.live()} role="alert">
        {alarm() ? `${local.name}. ${atRest().value}. ${atRest().note}` : ""}
      </span>
      <input
        type="range"
        aria-label={words("history")(local.name)}
        aria-valuetext={first.text}
        class={SLOTS.input()}
        disabled={first.isRaised ? true : undefined}
        max={48}
        min={0}
        step={1}
        value={48}
        onBlur={() => tile?.blur()}
        onInput={() => attach()?.input()}
        onKeyDown={(event) => tile?.key(event)}
      />
    </div>
  );
};

export { SensorTileGroup, SensorTileRoot };
export type { SensorAlarm, SensorTileGroupProps, SensorTileLabels, SensorTileRootProps };
