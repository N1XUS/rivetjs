import { Icon } from "@rivetjs/kit/icon";
import { AudioPlayer, useAudioPlayer } from "@rivetjs/ui/audio-player";
import { Button } from "@rivetjs/ui/button";
import { RotateCcw, RotateCw } from "lucide";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Custom Layout" };

// #region demo
const talk = speech(1);
const note = { duration: 48, peaks: peaksOf(48, talk), audioRef: voice(48, talk) };

function Skip(props: { by: number }) {
  const player = useAudioPlayer();
  return (
    <Button
      isIconOnly
      size="sm"
      variant="ghost"
      aria-label={`${Math.abs(props.by)} seconds ${props.by < 0 ? "back" : "forward"}`}
      onPress={() => player.seek(Math.max(0, player.position() + props.by))}
    >
      <Icon icon={props.by < 0 ? RotateCcw : RotateCw} size={16} />
    </Button>
  );
}

export function SkipPlayers() {
  return (
    <div class="grid w-full max-w-md gap-4">
      <AudioPlayer id="card" aria-label="Interview" {...note}>
        <AudioPlayer.Controls>
          <AudioPlayer.PlayButton />
          <AudioPlayer.Waveform />
          <AudioPlayer.Time />
          <AudioPlayer.Extra>
            <Skip by={-15} />
            <Skip by={15} />
          </AudioPlayer.Extra>
          <AudioPlayer.SpeedButton />
          <AudioPlayer.VolumeButton />
        </AudioPlayer.Controls>
        <AudioPlayer.Error />
      </AudioPlayer>
      <AudioPlayer aria-label="Voice note" variant="compact" {...note}>
        <AudioPlayer.Controls>
          <AudioPlayer.PlayButton />
          <AudioPlayer.Waveform />
          <AudioPlayer.Time />
          <AudioPlayer.Extra>
            <Skip by={-15} />
          </AudioPlayer.Extra>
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
      <SkipPlayers />
    </div>
  );
}
