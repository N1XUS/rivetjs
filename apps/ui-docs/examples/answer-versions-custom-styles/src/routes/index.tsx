import { AnswerVersions } from "@rivetjs/ui/answer-versions";

export const head = { title: "AnswerVersions: Custom Styles" };

// #region demo
const ANSWERS = [
  "Take the flat on Harbour Street. The rent is the same, and it has a lift.",
  "Harbour Street, for three reasons: the lift, the school five minutes away on foot, and a landlord who answers the same day. Mill Road is quieter, but the kitchen needs work.",
  "Harbour Street. Ask for the 15th, not the 1st: the painters need two weeks.",
];

export function Styled() {
  return (
    <AnswerVersions class="max-w-md" count={ANSWERS.length}>
      <AnswerVersions.Content class="font-serif text-lg leading-7">{(shown) => ANSWERS[shown()]}</AnswerVersions.Content>
      <AnswerVersions.Pager class="ms-0 mt-3 w-fit rounded-full bg-default" />
    </AnswerVersions>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Styled />
    </div>
  );
}
