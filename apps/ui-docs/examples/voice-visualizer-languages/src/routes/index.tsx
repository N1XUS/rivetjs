import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { VoiceVisualizer } from "@rivetjs/ui/voice-visualizer";

export const head = { title: "VoiceVisualizer: Bars and Languages" };

// #region demo
const voice = simulateVoice();
const WORDS = { listening: "Слухає", thinking: "Думає", speaking: "Говорить" };
const STATES = ["listening", "thinking", "speaking"] as const;

export function Ukrainian() {
  const step = signal(0);
  return (
    <div class="grid justify-items-center gap-6">
      <VoiceVisualizer lang="uk" size="lg" barCount={9} spacing="tight" state={STATES[step()]!} labels={WORDS} voice={voice} />
      <Button id="next" size="sm" variant="secondary" onPress={() => step.set((step() + 1) % 3)}>
        Next state
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Ukrainian />
    </div>
  );
}
