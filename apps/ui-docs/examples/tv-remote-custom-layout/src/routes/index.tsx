import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Custom layout" };

// #region demo
export function Kitchen() {
  const isOn = signal(true);
  const volume = signal(0.3);
  return (
    <TvRemote
      id="tv"
      class="max-w-sm"
      name="Kitchen TV"
      value={isOn()}
      onPowerChange={(next) => isOn.set(next)}
      volume={volume()}
      onVolumeChange={(next) => volume.set(next)}
    >
      {(remote) => (
        <>
          <div class="flex items-center justify-between">
            <h3 class="font-medium">Kitchen TV</h3>
            <TvRemote.PowerKey />
          </div>
          <TvRemote.Pad class="h-40">
            <TvRemote.Knob />
          </TvRemote.Pad>
          <div class="flex items-center justify-between">
            <Button size="sm" variant="secondary" aria-label="Quieter" onPress={() => remote.setVolume(volume() - 0.05)}>
              Quieter
            </Button>
            <span id="level" class="tabular-nums">
              {remote.volumeText()}
            </span>
            <Button id="louder" size="sm" variant="secondary" onPress={() => remote.setVolume(volume() + 0.05)}>
              Louder
            </Button>
          </div>
        </>
      )}
    </TvRemote>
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
