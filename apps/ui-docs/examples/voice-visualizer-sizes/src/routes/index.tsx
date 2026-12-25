import { VoiceVisualizer } from "@rivetjs/ui/voice-visualizer";

export const head = { title: "VoiceVisualizer: Sizes and colours" };

// #region demo
export function Sizes() {
  return (
    <div class="flex flex-wrap items-center justify-center gap-8">
      <VoiceVisualizer size="sm" state="speaking" statusLabel="" />
      <VoiceVisualizer size="md" state="speaking" color="accent" statusLabel="" />
      <VoiceVisualizer id="large" class="text-success" size="lg" state="speaking" color="current" statusLabel="" />
      <VoiceVisualizer id="off" size="lg" isDisabled statusLabel="Microphone off" />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Sizes />
    </div>
  );
}
