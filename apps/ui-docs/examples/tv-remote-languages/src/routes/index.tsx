import { signal } from "@rivetjs/reactivity";
import { TvRemote } from "@rivetjs/ui/tv-remote";

export const head = { title: "TvRemote: Languages" };

// #region demo
export function Wohnzimmer() {
  const volume = signal(0.4);
  const isMuted = signal(false);
  return (
    <TvRemote
      id="tv"
      lang="de"
      class="max-w-sm"
      name="Fernseher im Wohnzimmer"
      locale="de"
      labels={{
        pad: "Tastfeld. Pfeiltasten bewegen, Eingabe wählt",
        up: "Hoch",
        down: "Runter",
        left: "Links",
        right: "Rechts",
        volume: "Lautstärke",
        muted: "Stumm",
        mute: "Stumm",
        back: "Zurück",
      }}
      formatVolume={(volume) => String(Math.round(volume * 30))}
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
      <Wohnzimmer />
    </div>
  );
}
