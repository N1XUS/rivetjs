import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Switch } from "@rivetjs/ui/switch";
import { Transcript, type TranscriptWordData } from "@rivetjs/ui/transcript";

export const head = { title: "Transcript: While Somebody Speaks" };

// #region demo
// What a recogniser sends: the whole text so far, each time a little longer and a little better.
const HEARD = [
  "Good morning",
  "Good morning everyone",
  "Good morning everyone, let us",
  "Good morning everyone, let us start with the numbers of last week.",
  "Good morning everyone, let us start with the numbers of last week. Sales are up by a tenth.",
];
const wordsOf = (text: string): TranscriptWordData[] => text.split(" ").map((word, i) => ({ text: word, start: i * 0.5, speaker: "Maya" }));

export function Live() {
  const step = signal(0);
  const follows = signal(true);
  return (
    <div class="grid w-full max-w-sm gap-4">
      <Transcript class="h-28 overflow-y-auto" words={wordsOf(HEARD[step()]!)} currentTime={wordsOf(HEARD[step()]!).length * 0.5} autoScroll={follows()} />
      <div class="flex flex-wrap items-center justify-between gap-3">
        <Button id="next" size="sm" variant="secondary" onPress={() => step.set((step() + 1) % HEARD.length)}>
          Say more
        </Button>
        <Switch isSelected={follows}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            Follow the voice
          </Switch.Content>
        </Switch>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Live />
    </div>
  );
}
