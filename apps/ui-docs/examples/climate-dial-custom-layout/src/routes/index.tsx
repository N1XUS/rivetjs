import { ClimateDial } from "@rivetjs/ui/climate-dial";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "ClimateDial: Custom layout" };

// #region demo
const PRESETS = [
  { name: "Sleep", value: 18 },
  { name: "Movie", value: 22 },
  { name: "Yoga", value: 24 },
];

export function LivingRoom() {
  const mode = signal("auto");
  return (
    <ClimateDial id="climate" class="max-w-sm" label="Living room temperature" defaultValue={20} isDisabled={mode() === "off"} room={20}>
      {(climate) => (
        <>
          <ClimateDial.Light />
          <div class="relative mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 class="font-semibold">Living room</h3>
              <p id="words" class="text-sm text-muted">
                {mode() === "off" ? "Off" : climate.status()}
              </p>
            </div>
            <Segment id="mode" size="sm" aria-label="How it works" selectedKey={mode()} onSelectionChange={(key) => mode.set(String(key))}>
              <Segment.Item id="auto">Auto</Segment.Item>
              <Segment.Item id="off">Off</Segment.Item>
            </Segment>
          </div>
          <ClimateDial.Dial />
          <div id="presets" class="relative mt-4 flex justify-center gap-2">
            <For each={PRESETS} by={(preset) => preset.name}>
              {(preset) => (
                <Button size="sm" variant="secondary" isDisabled={mode() === "off"} onPress={() => climate.set(preset().value)}>
                  {preset().name}
                </Button>
              )}
            </For>
          </div>
        </>
      )}
    </ClimateDial>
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
