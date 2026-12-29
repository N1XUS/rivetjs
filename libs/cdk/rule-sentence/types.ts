/** One step of a try-out: a slot that is looked at, and what to say about it. */
export interface RuleStep {
  /** The slot that is looked at. */
  slot?: string;
  /** `false`: the rule stops here. @default true */
  isMet?: boolean;
  /** What to say about it. The last one stays. */
  text?: string;
}

/** The answer of a try-out: all at once, or step by step as it comes in. */
export type RuleSteps = readonly RuleStep[] | Promise<readonly RuleStep[]> | AsyncIterable<RuleStep>;

/** What an app passes to `attachRuleSentence`: what happens on a choice and on closing. */
export interface RuleSentenceOptions {
  /** An option was chosen, by a press or a key. */
  onChoose: (slot: string, option: HTMLElement) => void;
  /** Escape, Tab, or a press outside. Close it inside `update`. */
  onClose: () => void;
}

/** Drives an attached sentence, and lets go of it. */
export interface RuleSentenceController {
  /** `change` writes signals or elements. Everything that has another place, other words, or is new or gone afterwards, moves there. */
  update(change: () => void): void;
  /** Takes a press on an option. */
  choose(option: HTMLElement): void;
  /** Takes a `keydown` anywhere in the sentence. */
  key(event: KeyboardEvent): void;
  /** Lights the slots one after another. Resolves with the last step, or `undefined` when it was stopped. */
  tryOut(steps: RuleSteps, onStep: (step: RuleStep) => void): Promise<RuleStep | undefined>;
  /** Ends a try-out and takes its marks away. */
  halt(): void;
  /** Stops everything that moves and lets go of the page. */
  destroy(): void;
}
