import { simulateVoice } from "@rivetjs/cdk/voice";
import { VoiceVisualizer } from "@rivetjs/ui/voice-visualizer";

export const head = { title: "VoiceVisualizer: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <VoiceVisualizer
      class="text-success [--voice-visualizer-bar-width:6px] [--voice-visualizer-gap:10px] [--voice-visualizer-height:72px]"
      color="current"
      state="speaking"
      statusLabel="Mara is speaking"
      voice={simulateVoice()}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
