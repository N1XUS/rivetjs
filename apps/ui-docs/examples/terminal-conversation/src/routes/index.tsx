import { diffLines, resolveDiff } from "@rivetjs/cdk/diff-review";
import type { DiffDecisions } from "@rivetjs/cdk/diff-review";
import { EMPTY_OUTPUT, streamOutput } from "@rivetjs/cdk/terminal";
import type { TerminalOutput } from "@rivetjs/cdk/terminal";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { AnswerVersions } from "@rivetjs/ui/answer-versions";
import { Button } from "@rivetjs/ui/button";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { Checkpoint } from "@rivetjs/ui/checkpoint";
import { DiffReview } from "@rivetjs/ui/diff-review";
import { RunNotice } from "@rivetjs/ui/run-notice";
import type { RunNoticeReason } from "@rivetjs/ui/run-notice";
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { Subagents } from "@rivetjs/ui/subagents";
import { Terminal } from "@rivetjs/ui/terminal";
import type { TerminalStatus } from "@rivetjs/ui/terminal";
import { TextShimmer } from "@rivetjs/ui/text-shimmer";

import { ANSWERS, FILE, FOUND, researchFlats, runTests, writeAnswer } from "../agent.ts";

export const head = { title: "Terminal: A Conversation with an Agent" };

// #region demo
const CHANGES = diffLines(FILE.before, FILE.after);

export function Conversation() {
  const helpers = signal(FOUND);
  const answers = signal(ANSWERS);
  const shown = signal(ANSWERS.length - 1);
  const isBusy = signal(false);
  const reason = signal<RunNoticeReason | undefined>(undefined);
  const decisions = signal<DiffDecisions>({});
  const output = signal<TerminalOutput>(EMPTY_OUTPUT);
  const tests = signal<TerminalStatus | undefined>(undefined);
  let run: AbortController | undefined;
  let check: AbortController | undefined;

  /** Goes on from the words that are there. */
  const write = async () => {
    const { signal: stopped } = (run = new AbortController());
    isBusy.set(true);
    reason.set(undefined);
    try {
      if (!answers().at(-1)) await researchFlats((now) => helpers.set(now), stopped);
      for await (const words of writeAnswer(answers().at(-1)!, stopped)) answers.update((all) => [...all.slice(0, -1), all.at(-1)! + words]);
    } catch {
      reason.set(stopped.aborted ? "stopped" : navigator.onLine ? "failed" : "offline");
    }
    isBusy.set(false);
  };
  const again = () => {
    answers.update((all) => [...all, ""]);
    shown.set(answers().length - 1);
    void write();
  };
  const test = async (answered: DiffDecisions) => {
    check?.abort();
    if (CHANGES.some((part) => part.kind === "change" && !answered[part.id])) return tests.set(undefined);
    output.set(EMPTY_OUTPUT);
    tests.set("running");
    const { signal: stopped } = (check = new AbortController());
    await streamOutput(output, runTests(resolveDiff(CHANGES, answered)), { signal: stopped });
    if (!stopped.aborted) tests.set("passed");
  };
  onCleanup(() => {
    run?.abort();
    check?.abort();
  });

  return (
    <div class="flex w-full max-w-md flex-col gap-4 text-[15px] leading-6">
      <ChatMessage.User>
        <ChatMessage.Bubble>Which flat should we take, and from when?</ChatMessage.Bubble>
      </ChatMessage.User>
      <Subagents agents={helpers()} defaultExpanded={false} />
      <div>
        <AnswerVersions count={answers().length} index={shown} isPending={isBusy() || !!reason()} onAgain={again}>
          {(index) => {
            const isLast = () => index() === answers().length - 1;
            return (
              <>
                {answers()[index()] ? (
                  <StreamingText content={answers()[index()]!} isStreaming={isBusy() && isLast()} />
                ) : (
                  <TextShimmer isActive={isBusy()}>Writing</TextShimmer>
                )}
                <RunNotice reason={isLast() ? reason() : undefined} onAction={() => void write()} />
              </>
            );
          }}
        </AnswerVersions>
        <Checkpoint class="mt-2" count={2} time="14:02">
          <Checkpoint.Line />
          <Checkpoint.Later>
            <div class="flex flex-col gap-4 pt-1 pb-3">
              <ChatMessage.User>
                <ChatMessage.Bubble>Write that into the contract file and test it</ChatMessage.Bubble>
              </ChatMessage.User>
              <DiffReview decisions={decisions} file="rent.ts" parts={CHANGES} onDecisionsChange={(answered) => void test(answered)} />
              {tests() && <Terminal command="npm test" output={output()} status={tests()} title={tests() === "running" ? "Testing" : "Tests passed"} />}
            </div>
          </Checkpoint.Later>
        </Checkpoint>
      </div>
      <Button id="stop" class="self-center" isDisabled={!isBusy()} variant="secondary" onPress={() => run?.abort()}>
        Stop
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Conversation />
    </div>
  );
}
