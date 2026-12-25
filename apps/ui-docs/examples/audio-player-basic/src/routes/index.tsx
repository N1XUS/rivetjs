import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Usage" };

const talk = speech(1);

// #region demo
// `audioRef` makes the demo sound. With a file: `src="/voice-note.mp3"`.
export function Basic() {
  return <AudioPlayer class="max-w-md" aria-label="Voice note" duration={48} peaks={peaksOf(48, talk)} audioRef={voice(48, talk)} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}
