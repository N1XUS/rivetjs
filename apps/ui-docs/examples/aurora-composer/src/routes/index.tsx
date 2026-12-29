import { followStream, openMicrophone, simulateVoice, type VoiceInput } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Aurora } from "@rivetjs/ui/aurora";
import { Button } from "@rivetjs/ui/button";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { Mic, Plus, Square } from "lucide";

export const head = { title: "Aurora: Listening Composer" };

// #region demo
function ListeningComposer() {
  const isListening = signal(false);
  const usesMicrophone = signal(false);
  const isAsking = signal(false);
  const problem = signal("");
  // A made-up voice until you allow the microphone.
  const demo = simulateVoice();
  let input: VoiceInput | undefined;
  let close: (() => void) | undefined;
  let isGone = false;
  const stopMicrophone = () => {
    input?.stop();
    close?.();
    input = close = undefined;
  };
  onCleanup(() => {
    isGone = true;
    stopMicrophone();
  });

  const useMicrophone = async () => {
    problem.set("");
    isAsking.set(true);
    try {
      const microphone = await openMicrophone();
      // The page may have gone while the browser asked.
      if (isGone) return microphone.stop();
      stopMicrophone();
      input = followStream(microphone.stream);
      close = microphone.stop;
      usesMicrophone.set(true);
      isListening.set(true);
    } catch {
      problem.set("The microphone is not available. Check the permission in your browser.");
    } finally {
      isAsking.set(false);
    }
  };
  const toggle = () => {
    if (isListening()) {
      stopMicrophone();
      usesMicrophone.set(false);
    }
    isListening.set(!isListening());
  };

  return (
    <div class="flex w-full max-w-xl flex-col items-start gap-3">
      <PromptInput class="w-full">
        <PromptInput.Shell id="composer">
          <Aurora size={0.7} isActive={isListening()} voice={() => (input ? input.read() : demo())} />
          <PromptInput.Content>
            <PromptInput.TextArea placeholder="Ask about your trip" />
          </PromptInput.Content>
          <PromptInput.Toolbar>
            <PromptInput.ToolbarStart>
              <PromptInput.Action aria-label="Add files" tooltip="Add files">
                <Icon icon={Plus} size={16} />
              </PromptInput.Action>
            </PromptInput.ToolbarStart>
            <PromptInput.ToolbarEnd>
              <PromptInput.Action id="dictate" aria-label={isListening() ? "Stop listening" : "Dictate"} onPress={toggle}>
                {isListening() ? <Icon icon={Square} size={16} /> : <Icon icon={Mic} size={16} />}
              </PromptInput.Action>
              <PromptInput.Send />
            </PromptInput.ToolbarEnd>
          </PromptInput.Toolbar>
        </PromptInput.Shell>
      </PromptInput>
      <p id="status" role="status" class="text-sm text-muted">
        {problem() || (isListening() ? (usesMicrophone() ? "Listening to your microphone" : "Listening (demo voice)") : "Press the microphone to dictate")}
      </p>
      <Button size="sm" variant="secondary" isDisabled={usesMicrophone()} isPending={isAsking()} onPress={useMicrophone}>
        Use my microphone
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ListeningComposer />
    </div>
  );
}
