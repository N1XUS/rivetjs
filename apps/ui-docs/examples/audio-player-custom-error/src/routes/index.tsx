import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { Link } from "@rivetjs/ui/link";

export const head = { title: "AudioPlayer: Custom Error" };

// #region demo
// A file that does not play. With your own: `src="/interview.mp3"`.
const missing = (audio: HTMLAudioElement) => {
  audio.src = URL.createObjectURL(new Blob(["not audio"], { type: "audio/wav" }));
};

export function CustomError() {
  return (
    <AudioPlayer class="max-w-md" aria-label="Interview" duration={48} audioRef={missing}>
      <AudioPlayer.Controls />
      <AudioPlayer.Error
        title="This recording is not here"
        description={
          <>
            It may have moved. <Link href="#archive">Look in the archive</Link>
          </>
        }
      >
        <Link href="#download">Download</Link>
        <AudioPlayer.RetryButton>Try again</AudioPlayer.RetryButton>
      </AudioPlayer.Error>
    </AudioPlayer>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomError />
    </div>
  );
}
