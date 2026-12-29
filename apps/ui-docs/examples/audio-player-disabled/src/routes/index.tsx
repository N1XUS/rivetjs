import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Disabled" };

// #region demo
const talk = speech(1);
const note = { duration: 48, peaks: peaksOf(48, talk), audioRef: voice(48, talk) };

export function Disabled() {
  return (
    <div class="grid w-full max-w-md gap-4">
      <AudioPlayer id="off" aria-label="Locked recording" isDisabled {...note} />
      <AudioPlayer id="fixed" aria-label="Recording" {...note}>
        <AudioPlayer.Controls>
          <AudioPlayer.PlayButton />
          <AudioPlayer.Waveform />
          <AudioPlayer.Time />
          <AudioPlayer.SpeedButton isDisabled />
          <AudioPlayer.VolumeButton />
        </AudioPlayer.Controls>
        <AudioPlayer.Error />
      </AudioPlayer>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Disabled />
    </div>
  );
}
