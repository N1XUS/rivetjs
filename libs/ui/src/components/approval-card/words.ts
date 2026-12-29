import { approvalAnswerLabels, isApprovalSettled } from "@rivetjs/cdk/approval";
import type { Approval, ApprovalSettledStatus } from "@rivetjs/cdk/approval";
import { listFormatter } from "@rivetjs/cdk/i18n/list-formatter";

import { STATUS_LABEL } from "./labels.ts";
import type { ApprovalCardLabels } from "./labels.ts";
import type { ApprovalCardRootProps } from "./root.tsx";
import type { ApprovalCardWords } from "./types.ts";

/** Where the sentences come from: the app, the state and the labels. */
interface WordSources {
  /** The live props of the root, read at the moment they are needed. */
  props: Pick<ApprovalCardRootProps, "title" | "description" | "result" | "resultDescription">;
  /** State of the card, which decides what is said. */
  flow: Approval;
  /** Looks up a text: the one of the app, or ours. */
  label: <K extends keyof ApprovalCardLabels>(key: K) => ApprovalCardLabels[K];
  /** The language in which answers are listed. */
  locale: string;
}

/** The sentences of the card, which change with the answer. */
export interface CardWords {
  /** First line of the header: what is asked, then what was answered. */
  title: () => string;
  /** Second line of the header, empty when there is nothing more to say. */
  description: () => string;
  /** The given answers in one line, empty without questions. */
  answers: () => string;
  /** Says what the answer was, as a word or a sentence. */
  result: (status: ApprovalSettledStatus) => string;
  /** Says that an action failed, with the reason when the app wants it. */
  error: (reason: unknown) => string;
}

/** Creates the sentences of one card. Each is read anew, so all of them stay live. */
export function createWords({ props, flow, label, locale }: WordSources): CardWords {
  /** Reads words of the app, which may depend on the answer. */
  const read = (given: ApprovalCardWords | undefined, status: ApprovalSettledStatus): string | undefined =>
    typeof given === "function" ? given(status, flow.actionDetail()) : given;
  /** The title before the answer. Questions have titles of their own. */
  const askingTitle = (): string => props.title ?? (flow.questions().length ? "" : label("title"));
  /** What the settled card is about: the answers, or what was asked. */
  const subject = (): string => words.answers() || askingTitle();

  const words: CardWords = {
    title() {
      const status = flow.status();
      if (!isApprovalSettled(status)) return askingTitle();
      const hasOneLine = props.result === undefined && props.description === undefined;
      return hasOneLine ? `${words.result(status)}: ${subject()}` : words.result(status);
    },
    description() {
      const status = flow.status();
      if (!isApprovalSettled(status)) return props.description ?? "";
      return read(props.resultDescription, status) ?? (props.description === undefined ? "" : subject());
    },
    answers: () =>
      listFormatter(locale, { type: "unit" }).format(approvalAnswerLabels(flow.questions(), flow.answers())),
    result: (status) => read(props.result, status) ?? label(STATUS_LABEL[status]),
    error(reason) {
      const text = label("error");
      return typeof text === "function" ? text(reason) : text;
    },
  };
  return words;
}
