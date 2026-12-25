import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Aurora } from "@rivetjs/ui/aurora";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "PromptInput: Voice Look" };

// #region demo
const demoVoice = simulateVoice({ pace: 1.5 });

const transcribe = async () => {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  return "Plan a quiet Saturday in Lisbon with one museum";
};

function VoiceComposer() {
  const text = signal("");
  const isListening = signal(false);
  const isThinking = signal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    isThinking.set(false);
  };
  const send = () => {
    text.set("");
    isThinking.set(true);
    timer = setTimeout(stop, 4000);
  };
  return (
    <div class="grid w-full max-w-lg gap-3">
      <PromptInput id="composer" value={text} status={isThinking() ? "streaming" : "ready"} onSubmit={send} onStop={stop}>
        <PromptInput.Shell>
          <Aurora voice={demoVoice} isActive={isListening()} />
          <BorderBeam isActive={isThinking()} />
          <PromptInput.Content>
            <PromptInput.TextArea id="message" aria-label="Message" placeholder="Ask, or press the mic" />
          </PromptInput.Content>
          <PromptInput.Toolbar>
            <PromptInput.ToolbarEnd>
              <SpeechInput
                id="dictation"
                variant="composer"
                voice={demoVoice}
                getStream={() => Promise.resolve(null)}
                isDisabled={isThinking()}
                onStatusChange={(status) => isListening.set(status === "recording")}
                onTranscribe={transcribe}
                onText={(words) => text.set([text().trimEnd(), words].filter(Boolean).join(" "))}
              />
              <PromptInput.Send id="send" />
            </PromptInput.ToolbarEnd>
          </PromptInput.Toolbar>
        </PromptInput.Shell>
      </PromptInput>
      <p id="state" class="text-center text-sm text-muted">
        {isThinking() ? "Thinking" : isListening() ? "Listening to a demo voice" : "Demo voice and sample text"}
      </p>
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
