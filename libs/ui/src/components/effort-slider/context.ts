import { createContext, useContext } from "@rivetjs/reactivity";

import type { EffortLevel } from "./levels.ts";

/** What a component of yours inside `EffortSlider` can read and do. */
export interface EffortSliderState {
  /** The chosen level; while the thumb is pulled, the nearest one. */
  level: () => EffortLevel;
  /** All levels from the least to the most. */
  levels: () => readonly EffortLevel[];
  /** Chooses a level by its id, as the thumb does. */
  select: (id: string) => void;
}

export const EffortSliderContext = createContext<EffortSliderState | null>(null);

/** Gives a part the level, and names the part when there is no root. */
export const useEffort = (part: string): EffortSliderState => {
  const context = useContext(EffortSliderContext);
  if (!context) throw new Error(`${part} outside EffortSlider`);
  return context;
};

/** The level and what changes it, for a component of yours inside. */
export const useEffortSlider = (): EffortSliderState => useEffort("useEffortSlider");
