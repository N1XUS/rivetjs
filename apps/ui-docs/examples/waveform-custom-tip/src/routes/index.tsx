import { Waveform } from "@rivetjs/ui/waveform";
import { peaksOf, speech } from "../demo-audio.ts";

export const head = { title: "Waveform: Custom Tooltip" };

// #region demo
const peaks = peaksOf(138, speech(1));
const CHAPTERS = [
  { start: 0, name: "Intro" },
  { start: 40, name: "Questions" },
  { start: 100, name: "Next steps" },
];
const chapterAt = (time: number) => CHAPTERS.findLast((chapter) => chapter.start <= time)!.name;

export function Chapters() {
  return (
    <div class="grid w-full max-w-md gap-8">
      <Waveform id="talk" peaks={peaks} duration={138} tip={(time) => <>{chapterAt(time())}</>} />
      <Waveform peaks={peaks} duration={138} tip={null} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Chapters />
    </div>
  );
}
