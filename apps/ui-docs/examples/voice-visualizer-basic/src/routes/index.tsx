import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Segment } from "@rivetjs/ui/segment";
import { VoiceVisualizer } from "@rivetjs/ui/voice-visualizer";
import type { VoiceVisualizerState } from "@rivetjs/ui/voice-visualizer";

export const head = { title: "VoiceVisualizer: Usage" };

// #region demo
// With a call: `stream={remoteStream}`.
const voice = simulateVoice();

export function Basic() {
  const state = signal<VoiceVisualizerState>("listening");
  return (
    <div class="flex w-full flex-col items-center gap-8">
      <VoiceVisualizer size="lg" state={state()} voice={voice} />
      <div class="max-w-full overflow-x-auto p-1">
        <Segment
          aria-label="State"
          size="sm"
          class="max-w-full flex-wrap justify-center"
          selectedKey={state()}
          onSelectionChange={(key) => state.set(key as VoiceVisualizerState)}
        >
          <Segment.Item id="idle">Idle</Segment.Item>
          <Segment.Item id="connecting">Connecting</Segment.Item>
          <Segment.Item id="listening">Listening</Segment.Item>
          <Segment.Item id="thinking">Thinking</Segment.Item>
          <Segment.Item id="speaking">Speaking</Segment.Item>
        </Segment>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}
