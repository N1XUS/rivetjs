import type { WateringLanesOptions } from "@rivetjs/cdk/watering";
import { signal } from "@rivetjs/reactivity";

import { createAnswer } from "../../utils/answer.ts";
import type { Answer } from "../../utils/answer.ts";
import { createEvening } from "./evening.ts";
import type { Evening } from "./evening.ts";
import { createFormats } from "./formats.ts";
import type { Formats } from "./formats.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { Words } from "./labels.ts";
import type { WateringZonesRootProps } from "./root-props.ts";
import { createSentences } from "./sentences.ts";
import type { Sentences } from "./sentences.ts";
import { createSettingsView } from "./settings-view.ts";
import type { SettingsView } from "./settings-view.ts";
import { createStartStop } from "./start-stop.ts";
import type { StartStop } from "./start-stop.ts";

/** What a finger or a key is at: a zone, a line of the pump, or nothing. */
type Held = Parameters<NonNullable<WateringLanesOptions["onHold"]>>[0];

/** Everything about the evening that needs no element: state, words, and what can be asked for. */
export interface WateringModel {
  /** The plan and what has happened. */
  evening: Evening;
  /** How times and numbers are written. */
  formats: Formats;
  /** Words of the app, or ours. */
  words: Words;
  /** What the controller was asked, and whether it answered. */
  answer: Answer<"start" | "stop">;
  /** Which settings are open now. */
  settingsView: SettingsView;
  /** What is said about the evening. */
  sentences: Sentences;
  /** What the controller can be asked for. */
  controls: StartStop;
  /** Id of the zone under a finger, or of the one whose settings are open. */
  chosen(): string | undefined;
  /** The line of the pump that is moved. */
  line(): "stopAt" | "goAt" | undefined;
  /** The most minutes a zone may get. */
  most(): number;
  /** Remembers what a finger or a key is at. */
  hold(what: Held): void;
}

/** Puts the evening together out of the props. `near` is the language around the component. */
export function createWateringModel(props: WateringZonesRootProps, near: string): WateringModel {
  const held = signal<Held>(null);
  const formats = createFormats(props, near);
  const evening = createEvening(props);
  const answer = createAnswer<"start" | "stop">();
  const settingsView = createSettingsView();
  /** A word of the app, or ours. */
  const words: Words = (name) => props.labels?.[name] ?? DEFAULT_LABELS[name];
  /** The zone under a finger goes before the one whose settings are open. */
  const chosen = (): string | undefined => held()?.zone ?? evening.findZone(settingsView.view())?.id;
  const model: WateringModel = {
    evening,
    formats,
    words,
    answer,
    settingsView,
    sentences: createSentences(props, {
      evening,
      formats,
      words,
      answer,
      chosenZone: () => evening.findZone(chosen()),
      isLineHeld: () => !!held()?.line,
    }),
    controls: createStartStop(props, evening, answer, () => held.set(null)),
    chosen,
    line: () => held()?.line,
    most: () => props.maxMinutes ?? 30,
    hold: (what) => held.set(what),
  };
  return model;
}
