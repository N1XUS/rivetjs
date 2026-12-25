import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { SpeechInput } from "@rivetjs/ui/speech-input";
import { Plus } from "lucide";

export const head = { title: "SpeechInput: In a Composer" };

// #region demo
const demoVoice = simulateVoice({ pace: 1.5 });

const transcribe = async () => {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  return "Can we move the design review to Thursday afternoon?";
};

function Composer() {
  const text = signal("");
  // Dictated words go after the typed ones.
  const add = (words: string) => text.set([text().trimEnd(), words].filter(Boolean).join(" "));
  return (
    <div class="grid w-full max-w-lg gap-3">
      <PromptInput value={text}>
        <PromptInput.Shell>
          <PromptInput.Content>
            <PromptInput.TextArea id="message" aria-label="Message" placeholder="Write or dictate a message" />
          </PromptInput.Content>
          <PromptInput.Toolbar>
            <PromptInput.ToolbarStart>
              <PromptInput.Action aria-label="Add files" tooltip="Add files">
                <Icon icon={Plus} size={16} />
              </PromptInput.Action>
            </PromptInput.ToolbarStart>
            <PromptInput.ToolbarEnd>
              <SpeechInput id="dictation" variant="composer" voice={demoVoice} getStream={() => Promise.resolve(null)} onTranscribe={transcribe} onText={add} />
              <PromptInput.Send />
            </PromptInput.ToolbarEnd>
          </PromptInput.Toolbar>
        </PromptInput.Shell>
      </PromptInput>
      <p class="text-center text-sm text-muted">Demo voice and sample text. No microphone opens.</p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Composer />
    </div>
  );
}
