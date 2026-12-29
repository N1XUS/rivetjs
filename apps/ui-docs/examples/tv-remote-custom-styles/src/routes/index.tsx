import { signal } from "@rivetjs/reactivity";
import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Custom styles" };

// #region demo
export function Cinema() {
  const sent = signal("");
  return (
    <TvRemote id="tv" class="max-w-sm gap-2" name="Cinema" onMove={(direction) => sent.set(direction)} onPowerChange={() => {}}>
      <TvRemote.Pad class="h-44 rounded-lg bg-neutral-900 [&_button]:text-white/60">
        <TvRemote.Knob class="[&>*]:bg-fuchsia-500" />
        <TvRemote.Arrow direction="up" />
        <TvRemote.Arrow direction="down" />
      </TvRemote.Pad>
      <TvRemote.Keys>
        <TvRemote.PowerKey class="rounded-lg data-[state=on]:bg-fuchsia-600" />
        <TvRemote.BackKey class="rounded-lg" />
      </TvRemote.Keys>
      <p id="sent" class="sr-only">
        {sent()}
      </p>
    </TvRemote>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Cinema />
    </div>
  );
}
