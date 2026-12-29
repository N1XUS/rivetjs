import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { RadialDial } from "@rivetjs/ui/radial-dial";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "RadialDial: One dial, two settings" };

// #region demo
export function Oven() {
  const mode = signal<"heat" | "time">("heat");
  const heat = signal(180);
  const time = signal(40);
  const isHeat = () => mode() === "heat";
  return (
    <Card class="w-full max-w-sm items-center gap-6">
      <Card.Header class="w-full">
        <Card.Title>Sourdough, one loaf</Card.Title>
        <Card.Description id="plan">
          {heat()} °C for {time()} minutes
        </Card.Description>
      </Card.Header>
      <Segment id="mode" aria-label="What the dial sets" selectedKey={mode()} onSelectionChange={(key) => mode.set(key as "heat" | "time")}>
        <Segment.Item id="heat">Heat</Segment.Item>
        <Segment.Item id="time">Time</Segment.Item>
      </Segment>
      <RadialDial
        id="oven"
        aria-label={isHeat() ? "Heat" : "Time"}
        min={isHeat() ? 50 : 0}
        max={isHeat() ? 250 : 90}
        step={isHeat() ? 5 : 1}
        stepsPerMark={isHeat() ? 1 : 2}
        labelEvery={isHeat() ? 10 : 5}
        unit={isHeat() ? "°C" : "minutes"}
        color={isHeat() ? "var(--danger)" : undefined}
        value={isHeat() ? heat() : time()}
        onChange={(value) => (isHeat() ? heat : time).set(value)}
      />
      <Button fullWidth>Start baking</Button>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Oven />
    </div>
  );
}
