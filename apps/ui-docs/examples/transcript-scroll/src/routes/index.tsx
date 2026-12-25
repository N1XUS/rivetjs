import { AudioPlayer } from "@rivetjs/ui/audio-player";
import { Transcript } from "@rivetjs/ui/transcript";
import { peaksOf, voice } from "../demo-audio.ts";
import { loudnessOf, timed } from "../talk.ts";

export const head = { title: "Transcript: Long recording" };

const words = timed(
  [
    ["Ines", "How did you find out that people stopped halfway through the form?"],
    ["Paul", "We watched six of them fill it in. Everybody got to the address, looked for the postcode in a drawer, and never came back."],
    ["Ines", "So the form was too long?"],
    [
      "Paul",
      "That is what we thought first. But the length was fine. It asked for things people do not know by heart, and it forgot everything when you closed the page.",
    ],
    ["Ines", "What did you change?"],
    [
      "Paul",
      "Two things. We save after every field, and we ask for the postcode last. You can leave, find the letter, and come back the next day to the same spot.",
    ],
    ["Ines", "And that was enough?"],
    ["Paul", "Almost. We also wrote at the top what you need to have ready. That one sentence did more than all the design work before it."],
  ],
  84,
);
const sound = loudnessOf(words);

// #region demo
export function Interview() {
  return (
    <AudioPlayer class="max-w-md" aria-label="Interview with Paul" duration={84} peaks={peaksOf(84, sound)} audioRef={voice(84, sound, 130)}>
      <AudioPlayer.Controls />
      <AudioPlayer.Error />
      <Transcript class="h-52 overflow-y-auto overscroll-contain" words={words} />
    </AudioPlayer>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Interview />
    </div>
  );
}
