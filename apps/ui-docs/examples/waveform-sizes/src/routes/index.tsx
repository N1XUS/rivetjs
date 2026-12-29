import { Waveform } from "@rivetjs/ui/waveform";
import { peaksOf, speech } from "../demo-audio.ts";

export const head = { title: "Waveform: Sizes and colours" };

const peaks = peaksOf(60, speech(6));

// #region demo
export function Sizes() {
  return (
    <div class="flex w-full max-w-md flex-col gap-6">
      <Waveform class="w-full" size="sm" color="default" peaks={peaks} duration={60} defaultValue={20} aria-label="Small" />
      <Waveform class="w-full" size="md" peaks={peaks} duration={60} defaultValue={28} aria-label="Medium" />
      <Waveform id="lg" class="w-full text-success" size="lg" color="current" peaks={peaks} duration={60} defaultValue={40} aria-label="Large">
        <Waveform.Bars />
        <Waveform.Playhead />
      </Waveform>
      <Waveform id="tight" class="w-full" spacing="tight" peaks={peaks} duration={60} defaultValue={34} aria-label="Tight" />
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
