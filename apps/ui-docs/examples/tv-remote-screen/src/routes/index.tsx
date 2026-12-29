import { createDevice } from "@rivetjs/cdk/device";
import { signal } from "@rivetjs/reactivity";
import { TvRemote } from "@rivetjs/ui/tv-remote";

import { ROWS } from "../films.ts";

export const head = { title: "TvRemote: With the screen" };

// #region demo
export function LivingRoom() {
  // Your request to the television goes here.
  const power = createDevice({ value: true, send: () => new Promise<void>((resolve) => setTimeout(resolve, 700)) });
  const volume = signal(0.32);
  const isMuted = signal(false);
  const isPlaying = signal(false);
  return (
    <TvRemote
      id="remote"
      class="max-w-sm"
      name="Living room TV"
      {...power.state()}
      onPowerChange={(next) => power.ask(next)}
      volume={volume()}
      onVolumeChange={(next) => volume.set(next)}
      isMuted={isMuted()}
      onMutedChange={(next) => isMuted.set(next)}
      isPlaying={isPlaying()}
      onPlayPause={(next) => isPlaying.set(next)}
    >
      <TvRemote.Screen>
        <TvRemote.Shelves
          aria-label="Screen"
          rows={ROWS}
          defaultFocused={{ row: 0, column: 1 }}
          progress={0.38}
          onOpenChange={(isOpen) => isPlaying.set(isOpen)}
        />
      </TvRemote.Screen>
      <TvRemote.Controls />
      <TvRemote.Keys />
      <TvRemote.Status />
    </TvRemote>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LivingRoom />
    </div>
  );
}
