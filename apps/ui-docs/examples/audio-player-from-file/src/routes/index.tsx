import { AudioPlayer } from "@rivetjs/ui/audio-player";
import train from "../assets/voice-train.mp3?url";

export const head = { title: "AudioPlayer: Only a file" };

// #region demo
export function OnlyAFile() {
  return <AudioPlayer class="max-w-md" aria-label="Voice note from Mira" src={train} waveformSpacing="tight" />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OnlyAFile />
    </div>
  );
}
