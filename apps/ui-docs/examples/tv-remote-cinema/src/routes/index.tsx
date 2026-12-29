import { signal } from "@rivetjs/reactivity";
import { LightTile } from "@rivetjs/ui/light-tile";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";
import { TvRemote } from "@rivetjs/ui/tv-remote";

import { ROWS } from "../films.ts";

export const head = { title: "TvRemote: Film night" };

// #region demo
const LEVELS = [
  { value: "0", text: "off" },
  { value: "0.1", text: "10 %" },
  { value: "0.3", text: "30 %" },
];

export function Cinema() {
  const lamp = signal(0.7);
  const dimmed = signal("0.1");
  const volume = signal(0.32);
  const isPlaying = signal(false);
  let before = 0.7;
  const show = (isOpen: boolean) => {
    isPlaying.set(isOpen);
    if (isOpen) before = lamp();
    lamp.set(isOpen ? Number(dimmed()) : before);
  };
  return (
    <div class="flex w-full max-w-sm flex-col gap-5">
      <TvRemote
        id="cinema"
        name="Living room TV"
        volume={volume()}
        onVolumeChange={(next) => volume.set(next)}
        isPlaying={isPlaying()}
        onPlayPause={(next) => isPlaying.set(next)}
      >
        <TvRemote.Screen>
          <TvRemote.Shelves aria-label="Screen" rows={ROWS} onOpenChange={show} />
        </TvRemote.Screen>
        <TvRemote.Controls />
        <TvRemote.Keys />
      </TvRemote>
      <LightTile id="lamp" class="w-40" label="Floor lamp" value={lamp()} onChange={(next) => lamp.set(next as number)} />
      <RuleSentence
        id="dim"
        parts={["When a film starts, turn the floor lamp to ", { slot: "level" }]}
        slots={[{ id: "level", label: "Brightness", value: dimmed(), options: LEVELS }]}
        onChange={(_slot, value) => dimmed.set(value!)}
      />
    </div>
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
