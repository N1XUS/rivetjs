import { formatDuration } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Waveform } from "@rivetjs/ui/waveform";
import { peaksOf, speech } from "../demo-audio.ts";

export const head = { title: "Waveform: Events and Languages" };

// #region demo
const peaks = peaksOf(138, speech(1));

export function Events() {
  const moved = signal(0);
  const saved = signal(0);
  return (
    <div class="grid w-full max-w-md gap-3">
      <Waveform
        aria-label="Position"
        peaks={peaks}
        duration={138}
        valueText={(time, duration) => `${formatDuration(time)} von ${formatDuration(duration)}`}
        onChange={moved.set}
        onChangeEnd={saved.set}
      />
      <p class="flex gap-6 text-sm text-muted tabular-nums">
        <span id="moved">Now {formatDuration(moved())}</span>
        <span id="saved">Saved {formatDuration(saved())}</span>
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Events />
    </div>
  );
}
