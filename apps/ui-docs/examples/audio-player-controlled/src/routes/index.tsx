import { formatDuration } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Controlled" };

// #region demo
const talk = speech(1);
const note = { duration: 48, peaks: peaksOf(48, talk), audioRef: voice(48, talk) };

export function Controlled() {
  const isMuted = signal(false);
  const rate = signal(1);
  const time = signal(0);
  return (
    <div class="grid w-full max-w-md gap-4">
      <AudioPlayer aria-label="Voice note" isExclusive={false} isMuted={isMuted} playbackRate={rate} onTimeChange={time.set} {...note} />
      <div class="flex flex-wrap items-center gap-3">
        <Button id="fast" size="sm" variant="secondary" onPress={() => rate.set(2)}>
          Twice as fast
        </Button>
        <Button id="mute" size="sm" variant="secondary" onPress={() => isMuted.set(!isMuted())}>
          {isMuted() ? "Sound on" : "Sound off"}
        </Button>
        <span id="chapter" class="text-sm text-muted tabular-nums">
          {formatDuration(time())} {time() < 24 ? "Greeting" : "The plan"}
        </span>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Controlled />
    </div>
  );
}
