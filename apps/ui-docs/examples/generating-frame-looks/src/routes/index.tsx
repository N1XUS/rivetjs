import { signal } from "@rivetjs/reactivity";
import type { EffectLook, EffectPalette } from "@rivetjs/cdk/effects";
import { GeneratingFrame } from "@rivetjs/ui/generating-frame";
import { Segment } from "@rivetjs/ui/segment";
import { Switch } from "@rivetjs/ui/switch";
import pineImage from "../assets/cover-pine.jpg?image";

export const head = { title: "GeneratingFrame: Looks and colours" };

// #region demo
function Playground() {
  const look = signal<string | null>("dither");
  const palette = signal<string | null>("spectrum");
  const isDone = signal(false);
  return (
    <div class="grid w-full max-w-md grid-cols-1 gap-6">
      <GeneratingFrame id="stage" isDone={isDone()} label={() => "Composing the scene"} look={look() as EffectLook} palette={palette() as EffectPalette}>
        <img src={pineImage.src} alt="Misty pine forest on a hillside" />
      </GeneratingFrame>
      <div class="grid grid-cols-1 justify-items-start gap-3">
        <Segment id="look" aria-label="Look" size="sm" selectedKey={look}>
          <Segment.Item id="dither">Dither</Segment.Item>
          <Segment.Item id="pixel">Pixel</Segment.Item>
          <Segment.Item id="glow">Glow</Segment.Item>
        </Segment>
        <div class="-m-1 max-w-full overflow-x-auto p-1">
          <Segment aria-label="Palette" size="sm" selectedKey={palette}>
            <Segment.Item id="spectrum">Spectrum</Segment.Item>
            <Segment.Item id="brand">Brand</Segment.Item>
            <Segment.Item id="ocean">Ocean</Segment.Item>
            <Segment.Item id="ember">Ember</Segment.Item>
            <Segment.Item id="mono">Mono</Segment.Item>
          </Segment>
        </div>
        <Switch id="stage-done" isSelected={isDone}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            The picture is ready
          </Switch.Content>
        </Switch>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Playground />
    </div>
  );
}
