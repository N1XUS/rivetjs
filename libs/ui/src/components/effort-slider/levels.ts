/** The look of a level: as usual, a warning, or lit up. */
export type EffortTone = "default" | "warning" | "ultra";

/** One level of effort, a stop on the line. */
export interface EffortLevel {
  /** What the app knows the level by. */
  id: string;
  /** Name of the level in a word, such as "High". */
  label: string;
  /** One line about it, such as "Checks its own answer". */
  hint?: string;
  /** A short remark: "Recommended", "5× the usage". Also said by a screen reader. */
  badge?: string;
  /** `"warning"` colours the line and the badge. `"ultra"` is for the last level: its light covers the line. @default "default" */
  tone?: EffortTone;
}

/** Tells the look of a level, also when it has none of its own. */
export const toneOf = (level: EffortLevel): EffortTone => level.tone ?? "default";

export const EFFORT_LEVELS: readonly EffortLevel[] = [
  { id: "low", label: "Low", hint: "Quickest, for small questions" },
  { id: "medium", label: "Medium", hint: "Enough for most work", badge: "Recommended" },
  { id: "high", label: "High", hint: "Checks its own answer" },
  { id: "extra", label: "Extra", hint: "Goes into detail, takes longer" },
  {
    id: "max",
    label: "Max",
    hint: "Takes its time, fills your limit fast",
    badge: "5× the usage",
    tone: "warning",
  },
  {
    id: "ultra",
    label: "Ultra",
    hint: "All it has, for the hardest work",
    badge: "10× the usage",
    tone: "ultra",
  },
];
