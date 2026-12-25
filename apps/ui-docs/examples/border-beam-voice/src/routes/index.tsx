import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Button } from "@rivetjs/ui/button";
import { PromptInput } from "@rivetjs/ui/prompt-input";

export const head = { title: "BorderBeam: Voice" };

// #region demo
// With a microphone: `followStream(stream).read` from the same module.
const voice = simulateVoice();

function VoiceComposer() {
  const listening = signal(false);
  return (
    <div class="grid w-full max-w-lg justify-items-center gap-4">
      <PromptInput id="composer" class="w-full">
        <PromptInput.Shell>
          <BorderBeam motion="voice" voice={voice} isActive={listening()} />
          <PromptInput.Content>
            <PromptInput.TextArea aria-label="Message" placeholder={listening() ? "Listening…" : "Ask anything"} />
          </PromptInput.Content>
        </PromptInput.Shell>
      </PromptInput>
      <Button id="talk" variant="secondary" onPress={() => listening.set(!listening())}>
        {listening() ? "Stop listening" : "Start listening"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <VoiceComposer />
    </div>
  );
}
