import { SpeechInput } from "@rivetjs/ui/speech-input";

export const head = { title: "SpeechInput: Disabled" };

// #region demo
export function Disabled() {
  return (
    <div class="flex w-full max-w-sm flex-wrap items-center gap-4">
      <SpeechInput id="off" isDisabled onTranscribe={() => ""} />
      <SpeechInput id="off-composer" variant="composer" isDisabled onTranscribe={() => ""} />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Disabled />
    </div>
  );
}
