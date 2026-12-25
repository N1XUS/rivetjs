import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { peaksOf, speech, voice } from "../demo-audio.ts";

export const head = { title: "AudioPlayer: Error and retry" };

const talk = speech(4);

/** The first load gives a broken file, a retry the good one. */
const flaky = (audio: HTMLAudioElement) => {
  audio.src = URL.createObjectURL(new Blob(["not audio"], { type: "audio/wav" }));
  audio.load = () => voice(24, talk)(audio);
};

// #region demo
export function ErrorAndRetry() {
  return (
    <div class="flex w-full max-w-md flex-col gap-6">
      <p class="text-sm text-muted">Press play. Both files fail to load the first time.</p>
      <AudioPlayer id="card" duration={24} peaks={peaksOf(24, talk)} audioRef={flaky} onError={(error) => console.info(error.reason)} />
      <AudioPlayer id="pill" variant="compact" duration={24} peaks={peaksOf(24, talk)} audioRef={flaky} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ErrorAndRetry />
    </div>
  );
}
