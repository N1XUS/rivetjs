import { signal } from "@rivetjs/reactivity";
import { Waveform } from "@rivetjs/ui/waveform";
import { peaksOf, speech } from "../demo-audio.ts";

export const head = { title: "Waveform: Markers" };

// #region demo
const peaks = peaksOf(138, speech(1));
const COMMENTS = [
  { id: "c1", time: 21, text: "Start louder" },
  { id: "c2", time: 74, text: "Cut this pause" },
  { id: "c3", time: 110, text: "Good ending" },
];

export function Markers() {
  const open = signal(COMMENTS[0]!);
  return (
    <div class="grid w-full max-w-md gap-6">
      <Waveform size="lg" peaks={peaks} duration={138}>
        <Waveform.Bars />
        <Waveform.Playhead />
        {COMMENTS.map((comment) => (
          <button
            type="button"
            id={comment.id}
            aria-label={`Comment: ${comment.text}`}
            aria-pressed={open().id === comment.id}
            class="absolute -bottom-3 size-3 -translate-x-1/2 cursor-pointer rounded-full bg-warning outline-offset-2 after:absolute after:-inset-3 aria-pressed:bg-accent"
            style={{ left: `${(comment.time / 138) * 100}%` }}
            onClick={() => open.set(comment)}
          />
        ))}
      </Waveform>
      <p id="comment" class="text-sm">
        {open().text}
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Markers />
    </div>
  );
}
