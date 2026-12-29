import { untrack } from "@rivetjs/reactivity";

import type { WateringZonesState } from "./context.ts";
import type { EveningProps } from "./evening.ts";
import type { WateringModel } from "./model.ts";
import { ALL } from "./settings-view.ts";

/** Puts together what a function as children and `useWateringZones` get. */
export function createWateringState(
  props: EveningProps,
  model: WateringModel,
  defaultChildren: WateringZonesState["defaultChildren"],
): WateringZonesState {
  const { evening, formats, settingsView, controls, answer, sentences } = model;
  const { isOpen, open, view } = settingsView;
  const state: WateringZonesState = {
    zones: () => props.zones,
    settings: () => props.settings,
    plan: evening.plan,
    state: () => (props.skip ? "skipped" : (evening.progress()?.state ?? "planned")),
    isRunning: evening.isRunning,
    isLocked: evening.isLocked,
    sentence: sentences.sentence,
    asked: answer.asked,
    isUnanswered: answer.isUnanswered,
    start: controls.start,
    stop: controls.stop,
    waterAnyway: controls.waterAnyway,
    isOpen,
    openZone: () => evening.findZone(view()),
    open: (zone = ALL) => open(zone),
    close() {
      if (untrack(isOpen)) open(null);
    },
    change: evening.change,
    adjust: evening.adjust,
    formatMinutes: formats.minutes,
    formatVolume: formats.volume,
    formatPressure: formats.pressure,
    formatTime: formats.clock,
    defaultChildren,
  };
  return state;
}
