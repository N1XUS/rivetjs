import { signal } from "@rivetjs/reactivity";
import { AnswerVersions } from "@rivetjs/ui/answer-versions";
import { Button } from "@rivetjs/ui/button";

export const head = { title: "AnswerVersions: Controlled" };

// #region demo
const ANSWERS = [
  "Take the flat on Harbour Street. The rent is the same, and it has a lift.",
  "Harbour Street, for three reasons: the lift, the school five minutes away on foot, and a landlord who answers the same day. Mill Road is quieter, but the kitchen needs work.",
  "Harbour Street. Ask for the 15th, not the 1st: the painters need two weeks.",
];

export function Controlled() {
  const index = signal(2);
  return (
    <div class="flex w-full max-w-md flex-col gap-6 text-[15px] leading-6">
      <AnswerVersions count={ANSWERS.length} index={index}>
        {(shown) => ANSWERS[shown()]}
      </AnswerVersions>
      <Button id="first" class="self-center" isDisabled={index() === 0} variant="secondary" onPress={() => index.set(0)}>
        Back to the first answer
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Controlled />
    </div>
  );
}
