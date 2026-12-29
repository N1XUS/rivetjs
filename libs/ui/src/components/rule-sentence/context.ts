import type { RulePiece } from "@rivetjs/cdk/rule-sentence";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { RuleLabel } from "./labels.ts";
import type { RuleRun, RuleSlot } from "./root-props.ts";

/** A change that was asked for. */
export interface AskedChange {
  /** The id of the slot. */
  slot: string;
  /** What it should be, `null` for nothing. */
  value: string | null;
}

/** What a function child of a part gets, and `useRuleSentence()`. */
export interface RuleSentenceState {
  /** What a slot is asked to be, else what it is. */
  valueOf: (slot: string) => string | null;
  /** The same in the words of the sentence. */
  textOf: (slot: string) => string | null;
  /** All of it, as it is read out. */
  sentence: () => string;
  /** Id of the open slot, `null` for none. */
  openSlot: () => string | null;
  /** Opens a slot, or with `null` closes the open one. */
  open: (slot: string | null) => void;
  /** Asks for another value: `onChange` is called. */
  change: (slot: string, value: string | null) => void;
  /** Whether the rule is switched on, or asked to be. */
  isEnabled: () => boolean;
  /** Asks for it, as the switch does. */
  setEnabled: (isEnabled: boolean) => void;
  /** What was asked for and is not saved yet. */
  asked: () => AskedChange | undefined;
  /** The last change was not saved. */
  isUnanswered: () => boolean;
  /** Whether it is tried out right now. */
  isTrying: () => boolean;
  /** Tries it out, from the start. */
  tryOut: () => void;
  /** Ends a try-out and takes its words away. */
  stop: () => void;
  /** The line below the sentence: `next`, what a try-out says, "Not saved. Try again". */
  status: () => string;
  /** Whether that line is bad news. */
  isBad: () => boolean;
}

/** The state for a part that has a drawing of ours. */
export interface RuleSentencePartState extends RuleSentenceState {
  /** What we draw there ourselves. */
  defaultChildren: () => Content;
}

/** What the root shares with its parts, more than an app gets. */
export interface RuleSentenceContextValue {
  /** The rule and what can be done with it, open to apps. */
  rule: RuleSentenceState;
  /** One of our words, or the one of the app. */
  label: RuleLabel;
  /** Name of the rule, if it has one. */
  name: () => string | undefined;
  /** Whether the rule can be switched on and off. */
  hasSwitch: () => boolean;
  /** Whether the rule can be tried out. */
  hasTry: () => boolean;
  /** What it did lately, the newest first. */
  runs: () => readonly RuleRun[];
  /** The words and slots that are on the page. */
  pieces: () => RulePiece[];
  /** A slot as the app gave it. */
  slotOf: (id: string) => RuleSlot | undefined;
  /** The slot that is open on the page. */
  shownSlot: () => string | null;
  /** Id of what opens, for `aria-controls`. */
  listId: string;
  /** A press on a slot: opens it, or closes it again. */
  press: (slot: string) => void;
  /** Takes an option of the open list. */
  choose: (option: HTMLElement) => void;
  /** Closes it and puts the focus back on the slot. */
  close: (slot: string) => void;
  /** In a layout of the app the root says the status itself: the line may be left out. */
  isOwnLayout: boolean;
}

export const RuleSentenceContext = createContext<RuleSentenceContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useRule = (part: string): RuleSentenceContextValue => {
  const context = useContext(RuleSentenceContext);
  if (!context) throw new Error(`${part} outside RuleSentence`);
  return context;
};

/** The rule and what can be done with it, for a component of yours inside. */
export const useRuleSentence = (): RuleSentenceState => useRule("useRuleSentence").rule;
