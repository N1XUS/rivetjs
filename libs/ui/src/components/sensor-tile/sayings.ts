import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import type { SensorEvent, SensorWords } from "@rivetjs/cdk/sensor-tile";

import type { AlarmState } from "./alarm-state.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { SensorTileLabels } from "./labels.ts";
import type { Reading, Readings } from "./readings.ts";
import type { OwnProps } from "./root-props.ts";
import type { Timeline } from "./timeline.ts";

/** What the words of a tile are made from. All of it is tracked. */
interface SayingSource {
  /** What the sensor said, and when. */
  readings: Readings;
  /** The time the tile shows. */
  timeline: Timeline;
  /** What is wrong, and whether somebody answered. */
  alarm: AlarmState;
  /** The language of numbers and times. */
  locale: () => string;
}

/** The words of a moment, seen and spoken. */
type Saying = SensorWords & {
  /** The same in one sentence, for a screen reader. */
  text: string;
};

/** Everything the tile says, in the words of the app or ours. */
export interface Sayings {
  /** One of the words: from the app, or ours. */
  label: <Key extends keyof SensorTileLabels>(key: Key) => SensorTileLabels[Key];
  /** What the tile says now, at rest or during an alarm. */
  atRest: () => Saying;
  /** What it says at a share of the time, while somebody reads. */
  atShare: (share: number) => Saying;
  /** What a screen reader hears at once when something is wrong. */
  alert: () => string;
  /** Words on the button of the alarm. The button fades with the words it had. */
  action: () => string;
}

/** When something went on for the last time between two moments. */
const lastStart = (events: readonly SensorEvent[], from: number, to: number): number | undefined => {
  const starts = events.map((event) => event.from).filter((at) => at >= from && at <= to);
  return starts.length ? starts.reduce((last, at) => Math.max(last, at)) : undefined;
};

/** Writes the words of a tile. */
export function createSayings(props: OwnProps, source: SayingSource): Sayings {
  const { readings, timeline, alarm, locale } = source;
  const { from, momentAt, now, timeOf } = timeline;
  let lastAction = "";

  /** One of the words: from the app, or ours. */
  const label: Sayings["label"] = (key) => props.labels?.[key] ?? DEFAULT_LABELS[key];

  /** A value in words: "21.5 °C", "On", "No data". */
  const say = (value: Reading): string => {
    if (value === undefined) return label("unknown");
    if (props.valueText) return props.valueText(value);
    if (typeof value === "boolean") return label(value ? "on" : "off");
    const options = props.formatOptions ?? { maximumFractionDigits: 1 };
    return cachedIntl(Intl.NumberFormat, locale(), options).format(value);
  };

  /** The line under the value when nothing is wrong: the worst moment, or the last time it was on. */
  const calmNote = (): Pick<SensorWords, "note" | "noteLevel"> => {
    if (props.note !== undefined) return { note: props.note };
    const worst = readings.curve()?.worst;
    if (worst)
      return { note: label("worst")(say(worst.value), timeOf(worst.at)), noteLevel: worst.limit.level };
    if (props.history) return { note: props.limits?.length ? label("fine") : "" };
    const last = lastStart(props.events ?? [], from(), now());
    return { note: last === undefined ? label("never") : label("last")(timeOf(last)) };
  };

  /** The line under the title of an alarm: what became of the action, or its text. */
  const alarmNote = (): Pick<SensorWords, "note" | "noteLevel"> => {
    if (alarm.isAsked()) return { note: label("asked") };
    if (alarm.isUnanswered()) return { note: label("unanswered"), noteLevel: "danger" };
    return { note: alarm.alarm()?.text ?? "" };
  };

  /** What the tile says now, at rest or during an alarm. */
  const atRest = (): Saying => {
    const danger = alarm.alarm();
    const value = readings.latest();
    const said = say(value);
    const text = label("reading")(said, timeOf(now()));
    if (danger) return { value: danger.title, ...alarmNote(), text };
    return { value: said, level: readings.limitOf(value)?.level, ...calmNote(), text };
  };

  return {
    label,
    atRest,
    atShare(share) {
      const value = readings.valueAt(share);
      const said = say(value);
      const limit = readings.limitOf(value);
      const time = timeOf(momentAt(share));
      const note = limit?.text ? `${time}, ${limit.text}` : time;
      return {
        value: said,
        note,
        level: limit?.level,
        noteLevel: limit?.level,
        text: label("reading")(said, note),
      };
    },
    alert() {
      if (!alarm.alarm()) return "";
      const { note, value } = atRest();
      return `${props.name}. ${value}. ${note}`;
    },
    action() {
      const words = alarm.isUnanswered() ? label("retry") : alarm.alarm()?.action;
      lastAction = words ?? lastAction;
      return lastAction;
    },
  } satisfies Sayings;
}
