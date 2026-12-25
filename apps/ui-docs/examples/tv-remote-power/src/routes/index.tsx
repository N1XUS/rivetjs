import { signal } from "@rivetjs/reactivity";
import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Power without an answer" };

// #region demo
export function Kitchen() {
  const isOn = signal(false);
  const volume = signal(0.2);
  let tries = 0;
  // This television sleeps deeply: it answers the second time.
  const send = async (next: boolean) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    if (tries++ === 0) throw new Error("No answer");
    isOn.set(next);
  };
  return (
    <TvRemote
      id="kitchen-tv"
      class="max-w-sm"
      name="Kitchen TV"
      value={isOn()}
      onPowerChange={send}
      volume={volume()}
      onVolumeChange={(next) => volume.set(next)}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Kitchen />
    </div>
  );
}
