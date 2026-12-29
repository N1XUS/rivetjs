import { FileTrigger } from "@rivetjs/cdk/file-trigger";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Waveform } from "@rivetjs/ui/waveform";
import { speech, voice } from "../demo-audio.ts";

export const head = { title: "Waveform: From a file" };

const sample = async () => {
  const audio = new Audio();
  voice(12, speech(7))(audio);
  return new File([await (await fetch(audio.src)).blob()], "sample.wav", { type: "audio/wav" });
};

// #region demo
export function FromFile() {
  const file = signal<File | undefined>(undefined);
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <Waveform size="lg" class="w-full" spacing="tight" src={file()} isDisabled={!file()} />
      <p id="name" class="text-sm text-muted" role="status">
        {file()?.name ?? "No file yet."}
      </p>
      <div class="flex gap-2">
        <FileTrigger acceptedFileTypes={["audio/*"]} onSelect={(files) => file.set(files?.[0])}>
          <Button size="sm">Choose a file</Button>
        </FileTrigger>
        <Button id="sample" size="sm" variant="secondary" onPress={async () => file.set(await sample())}>
          Use a sample
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <FromFile />
    </div>
  );
}
