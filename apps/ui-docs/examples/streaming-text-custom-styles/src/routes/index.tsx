import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { StreamingText } from "@rivetjs/ui/streaming-text";

export const head = { title: "StreamingText: Custom styles" };

// #region demo
const LINE = "The harbour was quiet. Two boats came in before the rain, and nobody went to meet them.";

function Quote() {
  const text = signal(LINE);
  const isWriting = signal(false);
  const write = () => {
    text.set("");
    isWriting.set(true);
    setTimeout(() => {
      text.set(LINE);
      setTimeout(() => isWriting.set(false), 100);
    }, 200);
  };
  return (
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <StreamingText id="quote" class="min-h-32 font-serif text-2xl leading-8" content={text} isStreaming={isWriting} speed={40} showCaret={false} />
      <Button id="write" size="sm" variant="secondary" onPress={write}>
        Write it again
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Quote />
    </div>
  );
}
