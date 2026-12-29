import type { WateringProgress, WateringZone } from "@rivetjs/cdk/watering";

import type { Answer } from "../../utils/answer.ts";
import type { Evening, EveningProps } from "./evening.ts";
import type { Formats } from "./formats.ts";
import type { Words } from "./labels.ts";

/** What the sentence is made of, besides the props. */
export interface SentenceParts {
  /** The plan and what has happened. */
  evening: Evening;
  /** How times and numbers are written. */
  formats: Formats;
  /** Words of the app, or ours. */
  words: Words;
  /** What the controller was asked for. */
  answer: Answer<"start" | "stop">;
  /** The zone under a finger, or the one whose settings are open. */
  chosenZone: () => WateringZone | undefined;
  /** Whether one of the two lines of the pump is moved. */
  isLineHeld: () => boolean;
}

/** What is said about the evening, on screen and aloud. */
export interface Sentences {
  /** What happens now, or tonight. */
  sentence(): string;
  /** What has to be said aloud without being asked, or nothing. */
  news(): string;
  /** Whether the sentence tells of something that went wrong. */
  isBad(): boolean;
  /** What a press on the start button will do. */
  goText(): string;
}

/** Finds the words for the evening. Trouble goes first, then what is under a finger, then what happens. */
export function createSentences(props: EveningProps, parts: SentenceParts): Sentences {
  const { evening, formats, words, answer, chosenZone, isLineHeld } = parts;
  const { plan, progress } = evening;

  /** The first of these that has something to say. */
  const sentence = (): string => troubleText() ?? linesText() ?? runningText() ?? zoneText() ?? eveningText();
  /** Whether nobody answered, or the pump has failed. */
  const isBad = (): boolean => answer.isUnanswered() || (progress()?.state === "failed" && !props.skip);

  /** No answer, a skipped evening, or a pump that failed. */
  const troubleText = (): string | undefined => {
    const now = progress();
    if (answer.isUnanswered()) return words("unanswered");
    if (props.skip) return props.skip.text;
    if (now?.state !== "failed") return undefined;
    return words("failed")(
      formats.pressure(evening.pressure()),
      formats.minutes(Math.round(now.at - now.since)),
    );
  };
  /** Both lines of the pump, while one is moved. */
  const linesText = (): string | undefined => {
    const { pump } = props.settings;
    if (!isLineHeld() || !pump) return undefined;
    return words("lines")(formats.pressure(pump.stopAt), formats.pressure(pump.goAt));
  };
  /** What happens while the evening runs. */
  const runningText = (): string | undefined => {
    const now = progress();
    if (!now || !evening.isRunning()) return undefined;
    if (now.state === "rest" && props.settings.pump) return restText(now, props.settings.pump);
    if (now.state !== "water") return breakText(now);
    const left = formats.left(now.left[now.zone ?? ""] ?? 0);
    return words("watering")(nameOf(now.zone), left, formats.clock(plan().end));
  };
  /** What the chosen zone gets tonight. */
  const zoneText = (): string | undefined => {
    const zone = chosenZone();
    if (!zone) return undefined;
    const minutes = evening.need(zone);
    const times = plan().steps.filter((step) => step.zone === zone.id).length;
    if (!minutes) return words("zoneOff")(zone.name);
    return words("zone")(
      zone.name,
      formats.minutes(minutes),
      formats.litres(minutes * (zone.flow ?? 0)),
      times,
    );
  };
  /** The evening as a whole, before it begins or when it is over. */
  const eveningText = (): string => {
    const now = progress();
    if (!evening.total()) return words("allOff");
    if (now?.state === "done") return words("done")(formats.clock(now.at), formats.litres(plan().litres));
    if (now?.state === "stopped") {
      return words("stopped")(formats.left(now.at), formats.left(plan().end - now.at));
    }
    return words("tonight")(formats.clock(0), formats.clock(plan().end), plan().rests);
  };

  /** The pump waits for its pressure, or is back and has to rest a little longer. */
  const restText = (now: WateringProgress, pump: NonNullable<EveningProps["settings"]["pump"]>): string => {
    const pressure = evening.pressure();
    if (pressure >= pump.goAt - 0.001) return words("back")(formats.left(pump.rest - (now.at - now.since)));
    return words("resting")(formats.pressure(pressure), formats.pressure(pump.goAt));
  };
  /** A break longer than the pause between zones is one in which water sinks in. */
  const breakText = (now: WateringProgress): string => {
    const next = plan().steps.find((step) => step.zone !== undefined && step.from >= now.at - 0.01);
    const isPause = !next || next.from - now.since <= props.settings.gap + 0.1;
    return words(isPause ? "pausing" : "soaking")(nameOf(next?.zone));
  };
  /** Name of a zone, empty when it is gone. */
  const nameOf = (id: string | undefined): string => evening.findZone(id)?.name ?? "";

  const sentences: Sentences = {
    sentence,
    isBad,
    news() {
      const state = progress()?.state;
      const isNews = isBad() || props.skip || state === "rest" || state === "done";
      return isNews ? sentence() : "";
    },
    goText() {
      if (evening.isRunning()) return words("stop");
      if (props.skip) return words("anyway");
      const state = progress()?.state;
      if (state === "failed") return words("again");
      return words(state === "stopped" ? "goOn" : "start");
    },
  };
  return sentences;
}
