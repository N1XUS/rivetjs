import { Waveform } from "@rivetjs/ui/waveform";
import { peaksOf, speech } from "../demo-audio.ts";

export const head = { title: "Waveform: Tailwind CSS" };

// #region demo
const peaks = peaksOf(138, speech(1));

export function CustomStyles() {
  return (
    <Waveform
      class="max-w-md [--waveform-bar-width:4px] [--waveform-color:var(--success)] [--waveform-height:56px] [--waveform-track:var(--separator)]"
      barCount={40}
      peaks={peaks}
      duration={138}
      defaultValue={50}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
