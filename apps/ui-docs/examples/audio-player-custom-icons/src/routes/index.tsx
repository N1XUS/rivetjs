import { formatDuration } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { AudioLines, Headphones } from "lucide";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Custom Icons and Time" };

// #region demo
const talk = speech(1);
const note = { duration: 48, peaks: peaksOf(48, talk), audioRef: voice(48, talk) };

export function CustomIcons() {
  return (
    <AudioPlayer class="max-w-md" aria-label="Voice note" {...note}>
      <AudioPlayer.Controls>
        <AudioPlayer.PlayButton>{(player) => <Icon icon={player.status() === "playing" ? AudioLines : Headphones} size={20} />}</AudioPlayer.PlayButton>
        <AudioPlayer.Waveform />
        <AudioPlayer.Time>
          {(player) => (
            <>
              <b class="text-foreground">{formatDuration(player.seconds())}</b> of {formatDuration(player.duration())}
            </>
          )}
        </AudioPlayer.Time>
        <AudioPlayer.SpeedButton />
        <AudioPlayer.VolumeButton />
      </AudioPlayer.Controls>
      <AudioPlayer.Error />
    </AudioPlayer>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomIcons />
    </div>
  );
}
