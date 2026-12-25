import { computed, signal, type Signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { CopyButton } from "@rivetjs/ui/copy-button";
import { Label } from "@rivetjs/ui/label";
import { Segment } from "@rivetjs/ui/segment";
import { Slider } from "@rivetjs/ui/slider";
import { TextSwap } from "@rivetjs/ui/text-swap";

export const head = { title: "TextSwap: Build your own" };

// #region demo
const LINES = ["Your train leaves at 9:42", "Platform 7, on time", "Boarding closes soon"];

function Factor(props: { label: string; value: Signal<number>; min: number; max: number; step: number }) {
  return (
    <Slider class="w-full" minValue={props.min} maxValue={props.max} step={props.step} value={props.value}>
      <Label>{props.label}</Label>
      <Slider.Output />
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  );
}

function Builder() {
  const line = signal(0);
  const by = signal<string | null>("letter");
  const y = signal(0.6);
  const blur = signal(4);
  const scale = signal(0.9);
  const stagger = signal(20);
  const duration = signal(400);
  const animation = computed(() => ({
    by: by() as "text" | "word" | "letter",
    stagger: stagger(),
    duration: duration(),
    from: { y: y(), blur: blur(), scale: scale() },
  }));
  const recipe = () =>
    JSON.stringify(animation())
      .replace(/"(\w+)":/g, " $1: ")
      .replace(/}/g, " }");
  return (
    <Card class="grid w-full max-w-md gap-6">
      <div class="flex min-h-14 items-center justify-between gap-4">
        <TextSwap id="stage" class="text-xl font-semibold" animation={animation()}>
          {LINES[line() % LINES.length]!}
        </TextSwap>
        <Button id="play" size="sm" variant="secondary" onPress={() => line.set(line() + 1)}>
          Play
        </Button>
      </div>
      <div class="grid gap-4">
        <Segment aria-label="Moves by" size="sm" class="justify-self-start" selectedKey={by}>
          <Segment.Item id="text">Text</Segment.Item>
          <Segment.Item id="word">Word</Segment.Item>
          <Segment.Item id="letter">Letter</Segment.Item>
        </Segment>
        <Factor label="Distance (em)" value={y} min={-1.5} max={1.5} step={0.1} />
        <Factor label="Blur (px)" value={blur} min={0} max={12} step={1} />
        <Factor label="Scale" value={scale} min={0.2} max={1.8} step={0.1} />
        <Factor label="Stagger (ms)" value={stagger} min={0} max={80} step={5} />
        <Factor label="Duration (ms)" value={duration} min={100} max={1200} step={50} />
      </div>
      <div class="flex items-start justify-between gap-2 rounded-xl bg-default p-3">
        <code id="recipe" class="min-w-0 pt-1 text-xs break-words">
          {recipe()}
        </code>
        <CopyButton size="sm" source="#recipe" aria-label="Copy the recipe" />
      </div>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Builder />
    </div>
  );
}
