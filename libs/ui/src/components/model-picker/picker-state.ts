import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import type { ControlledState } from "@rivetjs/cdk/interactions";
import { untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import { accessorIfLive } from "../../utils/live.tsx";
import { EFFORT_LEVELS } from "../effort-slider/levels.ts";
import type { EffortLevel } from "../effort-slider/levels.ts";
import type { ModelPickerState, PickerModel } from "./context.ts";

/** The props that hold the choice: the model, its effort, and whether the panel is open. */
export interface PickerChoiceProps {
  /** The models to choose from, in the order of the list. */
  models: readonly PickerModel[];
  /** The id of a model; an accessor or a two-way Signal. */
  model?: string | Signal<string> | (() => string);
  /** The model to start with when the component holds it. @default the first model */
  defaultModel?: string;
  /** Called with the id when somebody chooses another model. */
  onModelChange?: (id: string) => void;
  /** From the least to the most. `null`: no effort. @default six, from "Low" to "Ultra" */
  levels?: readonly EffortLevel[] | null;
  /** The id of a level; an accessor or a two-way Signal. */
  effort?: string | Signal<string> | (() => string);
  /** The level to start with when the component holds it. @default the second level */
  defaultEffort?: string;
  /** Called with the id of every level the slider passes. */
  onEffortChange?: (id: string) => void;
  /** Whether the panel is open: a value, an accessor or a two-way Signal. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** Whether the panel starts open when the component holds it. @default false */
  defaultOpen?: boolean;
  /** Called when the panel opens or closes. */
  onOpenChange?: (isOpen: boolean) => void;
}

const NO_LEVELS: readonly EffortLevel[] = [];

/** Creates the choice, each part of it held by the app when it passes it and by the component otherwise. */
export function createPickerState(props: PickerChoiceProps): ModelPickerState {
  /** All models of the app, live. */
  const models = (): readonly PickerModel[] => props.models;
  /** The levels of the app, our six, or none. */
  const levels = (): readonly EffortLevel[] =>
    props.levels === null ? NO_LEVELS : (props.levels ?? EFFORT_LEVELS);

  const model: ControlledState<string> = controllable<string>(
    accessorIfLive(props, "model") as string | undefined,
    props.defaultModel ?? untrack(() => models()[0]?.id ?? ""),
    (id: string) => props.onModelChange?.(id),
  );
  const effort: ControlledState<string> = controllable<string>(
    accessorIfLive(props, "effort") as string | undefined,
    props.defaultEffort ?? untrack(() => (levels()[1] ?? levels()[0])?.id ?? ""),
    (id: string) => props.onEffortChange?.(id),
  );
  const open: ControlledState<boolean> = controllable<boolean>(
    accessorIfLive(props, "isOpen") as boolean | undefined,
    props.defaultOpen ?? false,
    (isOpen: boolean) => props.onOpenChange?.(isOpen),
  );

  const picker: ModelPickerState = {
    models,
    model: () => models().find(({ id }) => id === model.value()) ?? models()[0]!,
    selectModel: (id) => setControlledValue(model, id),
    levels,
    level: () => levels().find(({ id }) => id === effort.value()) ?? levels()[0],
    selectLevel: (id) => setControlledValue(effort, id),
    isOpen: () => open.value(),
    setOpen: (isOpen) => setControlledValue(open, isOpen),
  };
  return picker;
}
