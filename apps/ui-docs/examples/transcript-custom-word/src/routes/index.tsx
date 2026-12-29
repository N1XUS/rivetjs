import { formatDuration } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Transcript, type TranscriptWordData } from "@rivetjs/ui/transcript";

export const head = { title: "Transcript: Custom Turn and Word" };

// #region demo
const words: TranscriptWordData[] = [
  ["Tom", "Can we ship it today, Maya?"],
  ["Maya", "Yes. Ask Tom for the notes."],
].flatMap(([speaker, line], turn) => line!.split(" ").map((text, i) => ({ text, speaker, start: turn * 4 + i * 0.6 })));
const PEOPLE = /^(Maya|Tom)/;

export function Marked() {
  const says = signal("Press a word");
  return (
    <div class="grid w-full max-w-md gap-4">
      <Transcript words={words} currentTime={3} onSeek={(time) => says.set(`Go to ${formatDuration(time)}`)}>
        {(turn) => (
          <Transcript.Turn
            turn={turn()}
            speaker={
              <span class="flex items-center gap-2">
                <Avatar size="sm">
                  <Avatar.Fallback>{turn().speaker![0]}</Avatar.Fallback>
                </Avatar>
                {turn().speaker}, {formatDuration(turn().start)}
              </span>
            }
          >
            {(word) => (
              <Transcript.Word word={word()} class={PEOPLE.test(word().text) ? "font-semibold" : undefined}>
                {word().text}
                {word().text === "notes." ? (
                  <button type="button" id="note" aria-label="Note 1" class="px-1 text-xs text-accent" onClick={() => says.set("Release 4.2, page 3")}>
                    [1]
                  </button>
                ) : null}
              </Transcript.Word>
            )}
          </Transcript.Turn>
        )}
      </Transcript>
      <p id="says" class="text-sm text-muted">
        {says()}
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Marked />
    </div>
  );
}
