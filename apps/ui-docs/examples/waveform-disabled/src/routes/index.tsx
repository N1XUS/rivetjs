import { Waveform } from "@rivetjs/ui/waveform";
import { peaksOf, speech } from "../demo-audio.ts";

export const head = { title: "Waveform: Disabled" };

// #region demo
const peaks = peaksOf(138, speech(1));

export function Disabled() {
  return <Waveform class="max-w-md" isDisabled peaks={peaks} duration={138} defaultValue={60} />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Disabled />
    </div>
  );
}
