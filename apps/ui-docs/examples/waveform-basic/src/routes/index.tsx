import { formatDuration } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Waveform } from "@rivetjs/ui/waveform";
import { peaksOf, speech } from "../demo-audio.ts";

export const head = { title: "Waveform: Usage" };

// #region demo
// Loudness of 64 equal parts of the recording, 0-1.
const peaks = peaksOf(138, speech(1));

export function Basic() {
  const time = signal(42);
  return (
    <div class="flex w-full max-w-md items-center gap-3">
      <Waveform size="lg" peaks={peaks} duration={138} value={time} />
      <span id="time" class="min-w-10 text-end text-sm text-muted tabular-nums">
        {formatDuration(time())}
      </span>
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
