import {
  AnswerVersionsAgain,
  AnswerVersionsContent,
  AnswerVersionsPager,
  AnswerVersionsRoot,
} from "./answer-versions.tsx";
import type {
  AnswerVersionsAgainProps,
  AnswerVersionsContentProps,
  AnswerVersionsPagerProps,
  AnswerVersionsRootProps,
} from "./answer-versions.tsx";

/**
 * Several answers to one question in one place, with a way back and forth and a button that asks for one
 * more.
 */
export const AnswerVersions = Object.assign(AnswerVersionsRoot, {
  Root: AnswerVersionsRoot,
  Content: AnswerVersionsContent,
  Pager: AnswerVersionsPager,
  Again: AnswerVersionsAgain,
});

/** The props of all parts by name, such as `AnswerVersions["PagerProps"]`. */
export type AnswerVersions = {
  Props: AnswerVersionsRootProps;
  RootProps: AnswerVersionsRootProps;
  ContentProps: AnswerVersionsContentProps;
  PagerProps: AnswerVersionsPagerProps;
  AgainProps: AnswerVersionsAgainProps;
};

export {
  AnswerVersionsRoot,
  AnswerVersionsContent,
  AnswerVersionsPager,
  AnswerVersionsAgain,
  useAnswerVersions,
} from "./answer-versions.tsx";
export type {
  AnswerVersionsLabels,
  AnswerVersionsState,
  AnswerVersionsRootProps,
  AnswerVersionsContentProps,
  AnswerVersionsPagerProps,
  AnswerVersionsAgainProps,
  AnswerVersionsRootProps as AnswerVersionsProps,
} from "./answer-versions.tsx";

export { answerVersionsVariants } from "../../../styles/src/components/answer-versions/index.ts";

export type { AnswerVersionsVariants } from "../../../styles/src/components/answer-versions/index.ts";
