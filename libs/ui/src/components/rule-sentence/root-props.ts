import type { RulePart, RuleSteps } from "@rivetjs/cdk/rule-sentence";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { RuleSentenceState } from "./context.ts";
import type { RuleSentenceLabels } from "./labels.ts";

/** A value a slot can have, and how it is said. */
export interface RuleOption {
  /** What `onChange` gets when it is chosen. */
  value: string;
  /** As it stands in the sentence: "the sun sets". */
  text: string;
}

/** What a control of the app gets for its slot. */
export interface RuleControlState {
  /** What the slot is asked to be, else what it is. */
  value: () => string | null;
  /** Asks for another value, as an option does. The slot stays open. */
  change: (value: string | null) => void;
  /** Closes the slot and puts the focus back on it. */
  close: () => void;
}

/** A place in the sentence for a value that can be picked. */
export interface RuleSlot {
  /** The name `parts` and `onChange` use for it. */
  id: string;
  /** What it is about, for a screen reader: "Trigger". */
  label: string;
  /** What is set, `null` for nothing. */
  value: string | null;
  /** What can be picked, shown as a list. */
  options?: readonly RuleOption[];
  /** Instead of options: a control of yours. It is made when the slot opens and stays until it closes. */
  control?: (slot: RuleControlState) => Content;
  /** What the slot says in the sentence. @default the text of the option */
  text?: string;
  /** The slot may be empty: this option takes its value away, "No condition". */
  noneText?: string;
  /** Name of the empty slot: "Add a condition". */
  addLabel?: string;
}

/** One time the rule did something. */
export interface RuleRun {
  /** When it was, in words: "Yesterday 15:57". */
  when: string;
  /** What came of it: "2 lamps to 40 %". */
  text: string;
  /** Whether it did not work. */
  isFailed?: boolean;
}

/** What an app passes to `RuleSentence`: the sentence, its slots, and what happens on a change. */
export interface RuleSentenceRootProps extends Omit<ElementProps<"div">, "onChange"> {
  /** Name of the rule, above the sentence. */
  name?: string;
  /** The sentence: `["When ", { slot: "when" }, " then set ", { slot: "what" }]`, in the order of its language. */
  parts: readonly RulePart[];
  /** The slots that `parts` names, with their values. */
  slots: readonly RuleSlot[];
  /** Another value, `null` for none. While a returned promise is open the word is pale; if it fails, the old one comes back. */
  onChange?: (slot: string, value: string | null) => unknown;
  /** Whether the rule is switched on. @default true */
  isEnabled?: boolean;
  /** The switch next to the name. Without it there is none. */
  onEnabledChange?: (isEnabled: boolean) => unknown;
  /** Below the sentence, at rest: "Next: today at 15:58". */
  next?: string;
  /** What it did lately, the newest first. */
  runs?: readonly RuleRun[];
  /** Tries the rule out without touching a device. The slots light up in the order of the steps; `isMet: false` stops there. */
  onTry?: () => RuleSteps;
  /** Words in another language, only those you want to change. */
  labels?: Partial<RuleSentenceLabels>;
  /** The parts of the rule. @default Header, Sentence and Footer, as far as there is something for them */
  children?: PartChildren<RuleSentenceState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "children",
  "class",
  "isEnabled",
  "labels",
  "name",
  "next",
  "onChange",
  "onEnabledChange",
  "onKeyDown",
  "onTry",
  "parts",
  "ref",
  "runs",
  "slots",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<RuleSentenceRootProps, (typeof OWN_PROPS)[number]>;
