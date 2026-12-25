import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Segment } from "@rivetjs/ui/segment";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";

export const head = { title: "VoiceOrb: States" };

// #region demo
type State = "idle" | "listening" | "thinking" | "speaking" | "ended";

function States() {
  const state = signal<string | null>("listening");
  return (
    <div class="flex w-full flex-col items-center gap-6">
      <VoiceOrb id="orb" state={(state() ?? "idle") as State} voice={simulateVoice()} />
      <div class="max-w-full overflow-x-auto p-1">
        <Segment aria-label="State" selectedKey={state} size="sm">
          <Segment.Item id="idle">
            <span id="o-idle">Idle</span>
          </Segment.Item>
          <Segment.Item id="listening">
            <span id="o-listening">Listening</span>
          </Segment.Item>
          <Segment.Item id="thinking">
            <span id="o-thinking">Thinking</span>
          </Segment.Item>
          <Segment.Item id="speaking">
            <span id="o-speaking">Speaking</span>
          </Segment.Item>
          <Segment.Item id="ended">
            <span id="o-ended">Ended</span>
          </Segment.Item>
        </Segment>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <States />
    </div>
  );
}
