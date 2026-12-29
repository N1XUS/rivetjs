import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { RunNotice } from "@rivetjs/ui/run-notice";
import type { RunNoticeReason } from "@rivetjs/ui/run-notice";
import { StreamingText } from "@rivetjs/ui/streaming-text";

export const head = { title: "RunNotice: Usage" };

// #region demo
const ANSWER =
  "Start with Harbour Street. It has a lift, the rent is the same, and the school is five minutes away on foot. Mill Road is quieter, but the kitchen needs work and the bus comes only twice an hour.";

export function Stopped() {
  const text = signal(ANSWER.slice(0, 107));
  const reason = signal<RunNoticeReason | undefined>("stopped");
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    reason.set("stopped");
  };
  const goOn = () => {
    reason.set(undefined);
    clearInterval(timer);
    // In an app: ask the model to go on from the text that is there.
    timer = setInterval(() => {
      text.set(ANSWER.slice(0, text().length + 6));
      if (text().length === ANSWER.length) clearInterval(timer);
    }, 90);
  };
  onCleanup(() => clearInterval(timer));
  return (
    <div class="flex w-full max-w-md flex-col gap-6">
      <div class="text-[15px] leading-6">
        <StreamingText content={text()} isStreaming={!reason() && text().length < ANSWER.length} />
        <RunNotice reason={reason()} onAction={goOn} />
      </div>
      <Button id="stop" class="self-center" isDisabled={!!reason()} variant="secondary" onPress={stop}>
        Stop
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Stopped />
    </div>
  );
}
