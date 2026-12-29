import { createContext, useContext } from "@rivetjs/reactivity";

import type { EffortLevel } from "../effort-slider/levels.ts";
import type { ModelPickerLabels } from "./labels.ts";

/** One model that can be chosen, a row of the list. */
export interface PickerModel {
  /** What the app knows the model by. */
  id: string;
  /** Name of the model for people, such as "Balanced". */
  name: string;
  /** One line about it: "For most work". */
  description?: string;
  /** Shows the row but keeps people from choosing it. */
  isDisabled?: boolean;
}

/** What a component of yours inside `ModelPicker` can read and do. */
export interface ModelPickerState {
  /** All models that can be chosen, in the order of the list. */
  models: () => readonly PickerModel[];
  /** The chosen model, or the first one when nobody knows the id. */
  model: () => PickerModel;
  /** Chooses a model by its id, as a press on its row does. */
  selectModel: (id: string) => void;
  /** The levels of effort. Empty without effort. */
  levels: () => readonly EffortLevel[];
  /** The chosen level of effort, undefined without levels. */
  level: () => EffortLevel | undefined;
  /** Chooses a level by its id, as the slider does. */
  selectLevel: (id: string) => void;
  /** Whether the panel is open right now. */
  isOpen: () => boolean;
  /** Opens or closes the panel from your own code. */
  setOpen: (isOpen: boolean) => void;
}

/** What the root shares with its parts, more than an app gets. */
interface ModelPickerContextValue {
  /** The choice and everything that changes it. */
  picker: ModelPickerState;
  /** Looks up a text: the one of the app, or ours. */
  words: <K extends keyof ModelPickerLabels>(key: K) => ModelPickerLabels[K];
}

export const ModelPickerContext = createContext<ModelPickerContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const usePicker = (part: string): ModelPickerContextValue => {
  const context = useContext(ModelPickerContext);
  if (!context) throw new Error(`${part} outside ModelPicker`);
  return context;
};

/** What is chosen and what changes it, for a component of yours inside. */
export const useModelPicker = (): ModelPickerState => usePicker("useModelPicker").picker;
