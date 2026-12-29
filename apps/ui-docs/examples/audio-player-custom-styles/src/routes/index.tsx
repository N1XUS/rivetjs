import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Tailwind CSS" };

// #region demo
const talk = speech(1);
const note = { duration: 48, peaks: peaksOf(48, talk), audioRef: voice(48, talk) };

export function CustomStyles() {
  return (
    <AudioPlayer
      class="max-w-md bg-surface-secondary shadow-none [--audio-player-inset:20px] [--audio-player-play-size:56px] [--audio-player-radius:12px]"
      aria-label="Voice note"
      {...note}
    >
      <AudioPlayer.Controls>
        <AudioPlayer.PlayButton class="rounded-xl" />
        <AudioPlayer.Waveform class="[--waveform-color:var(--success)]" />
        <AudioPlayer.Time class="font-mono text-xs" />
        <AudioPlayer.SpeedButton class="rounded-lg" />
        <AudioPlayer.VolumeButton class="rounded-lg" />
      </AudioPlayer.Controls>
      <AudioPlayer.Error />
    </AudioPlayer>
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
