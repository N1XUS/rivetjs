import { signal } from "@rivetjs/reactivity";
import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Usage" };

// #region demo
export function Television() {
  const volume = signal(0.3);
  const isMuted = signal(false);
  return (
    <TvRemote
      id="tv"
      class="max-w-sm"
      name="Living room TV"
      onMove={(direction, steps) => console.log(direction, steps)}
      onSelect={() => console.log("OK")}
      volume={volume()}
      onVolumeChange={(next) => volume.set(next)}
      isMuted={isMuted()}
      onMutedChange={(next) => isMuted.set(next)}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Television />
    </div>
  );
}
