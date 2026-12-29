import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Controlled" };

// #region demo
export function Bedroom() {
  const volume = signal(0.45);
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-4">
      <TvRemote id="tv" name="Bedroom TV" volume={volume()} onVolumeChange={(next) => volume.set(next)} />
      <p id="said" class="text-sm text-muted">
        {Math.round(volume() * 100)} of 100
      </p>
      <Button id="night" size="sm" variant="secondary" onPress={() => volume.set(0.1)}>
        Everybody sleeps
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bedroom />
    </div>
  );
}
