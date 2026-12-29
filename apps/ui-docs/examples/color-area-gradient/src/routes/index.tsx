import { parseColor } from "@rivetjs/cdk/color";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { ColorArea } from "@rivetjs/ui/color-area";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "ColorArea: Several colors" };

// #region demo
const presets = [
  { name: "Sunset", colors: ["hsb(12, 82%, 100%)", "hsb(338, 70%, 100%)", "hsb(268, 62%, 100%)"] },
  { name: "Lagoon", colors: ["hsb(162, 60%, 100%)", "hsb(190, 78%, 100%)", "hsb(222, 74%, 100%)"] },
  { name: "Meadow", colors: ["hsb(62, 70%, 100%)", "hsb(96, 58%, 100%)", "hsb(150, 72%, 100%)"] },
];

export function GradientPicker() {
  // A two-way list of color strings: every dot writes its own entry.
  const colors = signal<string[]>(presets[0]!.colors);
  const mode = signal<string>("gradient");
  const isGradient = () => mode() === "gradient";
  const css = () => colors().map((color) => parseColor(color).toString("css"));
  const background = () => (isGradient() ? `linear-gradient(90deg, ${css().join(", ")})` : css()[1]!);

  return (
    <div class="flex w-full max-w-80 flex-col gap-4">
      <div class="h-16 rounded-2xl" data-preview style={{ background: background() }} />
      <ColorArea
        aria-label="Color"
        class="aspect-[4/3] max-w-none"
        colorSpace="hsb"
        soloIndex={isGradient() ? undefined : 1}
        values={colors}
        xChannel="hue"
        yChannel="saturation"
      >
        <ColorArea.Line />
        <For each={[0, 1, 2]} by={(index) => index}>
          {(index) => <ColorArea.Thumb index={index()} />}
        </For>
      </ColorArea>
      <Segment aria-label="Fill" selectedKey={mode} class="w-full">
        <Segment.Item id="gradient" class="flex-1">
          Gradient
        </Segment.Item>
        <Segment.Item id="solid" class="flex-1">
          One color
        </Segment.Item>
      </Segment>
      <div class="grid grid-cols-3 gap-2">
        {presets.map((preset) => (
          <Button class="w-full" variant="secondary" size="sm" onPress={() => colors.set(preset.colors)}>
            {preset.name}
          </Button>
        ))}
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <GradientPicker />
    </div>
  );
}
