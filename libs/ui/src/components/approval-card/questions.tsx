import type { ApprovalQuestion } from "@rivetjs/cdk/approval";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { QuestionContext, questionId, useCard, useQuestion } from "./context.ts";
import { ApprovalCardCustomAnswer, ApprovalCardOptions } from "./options.tsx";
import type { ApprovalCardPartProps, ApprovalCardTextProps, ClassProps } from "./types.ts";

const SLOTS = approvalCardVariants();

/** Props of the box that holds all questions. */
export interface ApprovalCardQuestionsProps extends Omit<ApprovalCardPartProps, "children"> {
  /** How a question is drawn. @default (question) => <ApprovalCard.Question question={question()} /> */
  children?: (question: () => ApprovalQuestion, index: () => number) => Content;
}

/** The questions, one shown at a time. */
export const ApprovalCardQuestions = (props: ApprovalCardQuestionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { flow } = useCard("ApprovalCard.Questions");
  const draw = local.children;
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.questions, local.class)}
      data-slot="approval-card-questions"
    >
      <For each={() => flow.questions()} by={(question: ApprovalQuestion) => question.id}>
        {(question: () => ApprovalQuestion, index: () => number) =>
          draw ? draw(question, index) : <ApprovalCardQuestion question={question()} />
        }
      </For>
    </div>
  );
};

/** Props of one question, which takes every attribute of a `div`. */
export interface ApprovalCardQuestionProps extends ApprovalCardPartProps {
  /** The question to draw, one of `questions`. */
  question: ApprovalQuestion;
}

/** One question. It is there all the time and opens when it is its turn. */
export const ApprovalCardQuestion = (props: ApprovalCardQuestionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "question"]);
  const { flow } = useCard("ApprovalCard.Question");
  /** The question as the app has it now, for the parts inside. */
  const question = (): ApprovalQuestion => local.question;
  /** Tells whether it is the turn of this question. */
  const isShown = (): boolean => flow.question()?.id === question().id;
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.fold, local.class)}
      data-approval-question={question().id}
      data-open={isShown() ? "true" : undefined}
      inert={!isShown()}
    >
      <Provider token={QuestionContext} value={question}>
        <div class={SLOTS.foldInner()} data-slot="approval-card-question">
          {local.children ?? (
            <>
              <ApprovalCardQuestionHeader />
              <ApprovalCardQuestionDescription />
              {!!question().options?.length && <ApprovalCardOptions />}
              {question().allowCustom && <ApprovalCardCustomAnswer />}
            </>
          )}
        </div>
      </Provider>
    </div>
  );
};

/** The row with the title and "1 of 3". */
export const ApprovalCardQuestionHeader = (props: ApprovalCardPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.questionHeader, local.class)}>
      {local.children ?? (
        <>
          <ApprovalCardQuestionTitle />
          <ApprovalCardQuestionStep />
        </>
      )}
    </div>
  );
};

/** Names the question and its options; takes focus when the question comes. */
export const ApprovalCardQuestionTitle = (props: ApprovalCardTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const card = useCard("ApprovalCard.QuestionTitle");
  const question = useQuestion("ApprovalCard.QuestionTitle");
  return (
    <p
      {...rest}
      id={questionId(card, question())}
      class={composeSlotClassName(SLOTS.questionTitle, local.class)}
      tabIndex={-1}
      data-approval-focus=""
    >
      {local.children ?? question().title}
    </p>
  );
};

/** Says "1 of 3"; draws nothing when there is one question. */
export const ApprovalCardQuestionStep = (props: ClassProps): JSX.Element => {
  const { flow, label } = useCard("ApprovalCard.QuestionStep");
  const question = useQuestion("ApprovalCard.QuestionStep");
  /** Place of this question in the list, counted from 1. */
  const place = (): number => flow.questions().findIndex((item) => item.id === question().id) + 1;
  return (
    <>
      {flow.questions().length > 1 && (
        <span class={composeSlotClassName(SLOTS.step, props.class)}>
          {label("step")(place(), flow.questions().length)}
        </span>
      )}
    </>
  );
};

/** The line under the title, when the question has one. */
export const ApprovalCardQuestionDescription = (props: ClassProps): JSX.Element => {
  const card = useCard("ApprovalCard.QuestionDescription");
  const question = useQuestion("ApprovalCard.QuestionDescription");
  return (
    <>
      {question().description !== undefined && (
        <p
          id={`${questionId(card, question())}-description`}
          class={composeSlotClassName(SLOTS.questionDescription, props.class)}
        >
          {question().description}
        </p>
      )}
    </>
  );
};
