import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Colours, Bars and Time" };

// #region demo
const talk = speech(1);
const note = { duration: 48, peaks: peaksOf(48, talk), audioRef: voice(48, talk) };

export function Looks() {
  return (
    <div class="grid w-full max-w-md gap-4">
      <AudioPlayer id="quiet" aria-label="Quiet player" color="default" {...note}>
        <AudioPlayer.Controls>
          <AudioPlayer.PlayButton />
          <AudioPlayer.Waveform spacing="tight" barCount={80} />
          <AudioPlayer.Time format="remaining" />
          <AudioPlayer.SpeedButton rates={[1, 1.5, 2]} />
          <AudioPlayer.VolumeButton />
        </AudioPlayer.Controls>
        <AudioPlayer.Error />
      </AudioPlayer>
      <AudioPlayer aria-label="Compact player" variant="compact" {...note} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Looks />
    </div>
  );
}
