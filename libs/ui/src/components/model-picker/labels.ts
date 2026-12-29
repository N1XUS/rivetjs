/** The words of the picker, for another language or another tone. */
export interface ModelPickerLabels {
  /** Name of the list and of the panel. */
  model: string;
  /** Stands before the level of effort. */
  effort: string;
  /** What a screen reader hears on the button. `level` is undefined without effort. */
  trigger: (model: string, level: string | undefined) => string;
}

export const DEFAULT_LABELS: ModelPickerLabels = {
  model: "Model",
  effort: "Effort",
  trigger: (model, level) => (level ? `Model: ${model}, effort: ${level}` : `Model: ${model}`),
};
