import { onCleanup, signal } from "@rivetjs/reactivity";
import { AnswerVersions } from "@rivetjs/ui/answer-versions";
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { TextShimmer } from "@rivetjs/ui/text-shimmer";

export const head = { title: "AnswerVersions: Usage" };

// #region demo
const ANSWERS = [
  "Take the flat on Harbour Street. The rent is the same, and it has a lift.",
  "Harbour Street, for three reasons: the lift, the school five minutes away on foot, and a landlord who answers the same day. Mill Road is quieter, but the kitchen needs work.",
  "Harbour Street. Ask for the 15th, not the 1st: the painters need two weeks.",
];
const MORE = "Harbour Street. If the lift matters less to you than a garden, look at Mill Road once more in the afternoon, when the sun is in it.";

export function WhichFlat() {
  const answers = signal(ANSWERS);
  const index = signal(2);
  const isWriting = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const again = () => {
    isWriting.set(true);
    answers.update((all) => [...all, ""]);
    index.set(answers().length - 1);
    const write = (text: string) => {
      answers.update((all) => [...all.slice(0, -1), text]);
      isWriting.set(text.length < MORE.length);
      if (isWriting()) timer = setTimeout(write, 90, MORE.slice(0, text.length + 8));
    };
    // In an app: ask the model, and write what it sends.
    timer = setTimeout(write, 900, MORE.slice(0, 8));
  };
  onCleanup(() => clearTimeout(timer));
  return (
    <AnswerVersions class="max-w-md text-[15px] leading-6" count={answers().length} index={index} isPending={isWriting()} onAgain={again}>
      {(shown) =>
        answers()[shown()] ? (
          <StreamingText content={answers()[shown()]!} isStreaming={isWriting() && shown() === answers().length - 1} />
        ) : (
          <TextShimmer>Writing</TextShimmer>
        )
      }
    </AnswerVersions>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <WhichFlat />
    </div>
  );
}
