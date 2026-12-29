import { signal } from "@rivetjs/reactivity";
import { AnswerVersions } from "@rivetjs/ui/answer-versions";
import { ChatMessageActions } from "@rivetjs/ui/chat-message-actions";

export const head = { title: "AnswerVersions: Custom Layout" };

// #region demo
const ANSWERS = [
  "Take the flat on Harbour Street. The rent is the same, and it has a lift.",
  "Harbour Street, for three reasons: the lift, the school five minutes away on foot, and a landlord who answers the same day. Mill Road is quieter, but the kitchen needs work.",
  "Harbour Street. Ask for the 15th, not the 1st: the painters need two weeks.",
];

export function WithActions() {
  const index = signal(2);
  return (
    <AnswerVersions class="max-w-md text-[15px] leading-6" count={ANSWERS.length} index={index}>
      <AnswerVersions.Content>{(shown) => ANSWERS[shown()]}</AnswerVersions.Content>
      <ChatMessageActions class="-ms-2 mt-2">
        <ChatMessageActions.Copy text={() => ANSWERS[index()]!} />
        <AnswerVersions.Again onPress={() => index.set(0)} />
        <AnswerVersions.Pager />
      </ChatMessageActions>
    </AnswerVersions>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <WithActions />
    </div>
  );
}
