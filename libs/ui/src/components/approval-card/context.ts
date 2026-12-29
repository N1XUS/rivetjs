import type { Approval, ApprovalQuestion } from "@rivetjs/cdk/approval";
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { ApprovalCardLabels } from "./labels.ts";
import type { ApprovalCardTone } from "./types.ts";
import type { CardWords } from "./words.ts";

/** Which actions have a handler of the app. Only these get a button. */
interface HandledActions {
  /** Whether the app can act on a yes. */
  approve: boolean;
  /** Whether the app can act on a no. */
  reject: boolean;
  /** Whether the app can act on a wish for changes. */
  requestChanges: boolean;
  /** Whether the app can take an answer back. */
  undo: boolean;
}

/** What the root shares with its parts, more than an app gets. */
export interface ApprovalCardContextValue {
  /** State and actions, which an app can use too. */
  flow: Approval;
  /** Start of all ids in the card, which name it and its questions. */
  id: string;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof ApprovalCardLabels>(key: K) => ApprovalCardLabels[K];
  /** The sentences that follow from the state of the card. */
  words: CardWords;
  /** How serious the question is, for the colours. */
  tone: () => ApprovalCardTone;
  /** What stands on the Approve button. */
  approveLabel: () => Content;
  /** What stands on Next at the last question. */
  submitLabel: () => Content;
  /** Actions that have a handler: only these get a button. */
  has: HandledActions;
  /** Closes the card for the app; undefined without `onDismiss`. */
  dismiss: (() => void) | undefined;
}

export const ApprovalCardContext = createContext<ApprovalCardContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useCard = (part: string): ApprovalCardContextValue => {
  const card = useContext(ApprovalCardContext);
  if (!card) throw new Error(`${part} must be rendered inside ApprovalCard.Root.`);
  return card;
};

/** State and actions of the card around, for a component of yours inside it. */
export const useApprovalCard = (): Approval => useCard("useApprovalCard").flow;

/** The question that the parts inside `ApprovalCard.Question` belong to. */
export const QuestionContext = createContext<(() => ApprovalQuestion) | null>(null);

/** Gives a part its question, and names the part when it stands outside of one. */
export const useQuestion = (part: string): (() => ApprovalQuestion) => {
  const question = useContext(QuestionContext);
  if (!question) throw new Error(`${part} must be rendered inside ApprovalCard.Question.`);
  return question;
};

/** Id of the title of a question, which names its options. */
export const questionId = (card: Pick<ApprovalCardContextValue, "id">, question: ApprovalQuestion): string =>
  `${card.id}-${question.id}`;
