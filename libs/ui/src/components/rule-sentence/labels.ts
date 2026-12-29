/** Every word of ours in the rule, for another language or another tone. */
export interface RuleSentenceLabels {
  /** On the button that tries the rule out. */
  tryOut: string;
  /** On the same button while it is tried out. */
  stop: string;
  /** Below the sentence while it is tried out. */
  trying: string;
  /** Below the sentence when the rule is switched off. */
  off: string;
  /** Below the sentence when nobody took the change. */
  unsaved: string;
  /** Below the sentence when nobody answered the try-out. */
  untried: string;
  /** Name of the list of the last runs. */
  runs: string;
  /** Name of the switch of a rule without a name. */
  enabled: string;
}

/** Our English words, used where an app gives none. */
export const DEFAULT_LABELS: RuleSentenceLabels = {
  tryOut: "Try it",
  stop: "Stop",
  trying: "As if it happened now",
  off: "Off",
  unsaved: "Not saved. Try again",
  untried: "Could not try it",
  runs: "Last runs",
  enabled: "Enabled",
};

/** Gives one of the words: from the app, or ours. */
export type RuleLabel = <Key extends keyof RuleSentenceLabels>(key: Key) => RuleSentenceLabels[Key];
