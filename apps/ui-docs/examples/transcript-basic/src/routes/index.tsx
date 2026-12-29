import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { Separator } from "@rivetjs/ui/separator";
import { Transcript } from "@rivetjs/ui/transcript";
import { peaksOf, voice } from "../demo-audio.ts";
import { loudnessOf, timed } from "../talk.ts";

export const head = { title: "Transcript: Follow a player" };

// #region demo
const words = timed(
  [
    ["Maya", "Sign-in is moved to sessions and the tests pass."],
    ["Tom", "Nice. Can we ship it today, or wait for the review?"],
    ["Maya", "Ship it today. I will watch the errors for an hour."],
  ],
  24,
);
const sound = loudnessOf(words);

export function Standup() {
  return (
    <AudioPlayer class="max-w-md" duration={24} peaks={peaksOf(24, sound)} audioRef={voice(24, sound)} mediaMetadata={{ title: "Weekly standup" }}>
      <AudioPlayer.Meta>
        <AudioPlayer.Title>Weekly standup</AudioPlayer.Title>
        <AudioPlayer.Description>Recorded today, 2 people</AudioPlayer.Description>
      </AudioPlayer.Meta>
      <AudioPlayer.Controls />
      <AudioPlayer.Error />
      <Separator />
      <Transcript words={words} />
    </AudioPlayer>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Standup />
    </div>
  );
}
