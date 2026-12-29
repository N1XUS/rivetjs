import { signal } from "@rivetjs/reactivity";
import type { EffectLook, EffectPalette } from "@rivetjs/cdk/effects";
import { Segment } from "@rivetjs/ui/segment";
import { WaveTransition } from "@rivetjs/ui/wave-transition";
import duneImage from "../assets/cover-dune.jpg?image";
import emberImage from "../assets/cover-ember.jpg?image";

export const head = { title: "WaveTransition: Looks, colours, pace" };

// #region demo
// Your own look: strength (0–1) and the cell's column and row in, opacity out. This one draws diagonal lines.
const lines: EffectLook = (strength, x, y) => ((x + y) % 4 < 2 ? strength : strength * 0.15);

function Track() {
  const isPlaying = signal(false);
  const look = signal<string | null>("dither");
  const palette = signal<string | null>("spectrum");
  const pace = signal<string | null>("1");
  return (
    <div class="grid justify-items-center gap-6">
      <WaveTransition
        id="track"
        class="h-64 w-64"
        duration={Number(pace())}
        isActive={isPlaying}
        look={look() === "own" ? lines : (look() as EffectLook)}
        palette={palette() as EffectPalette}
      >
        <WaveTransition.Content>
          <WaveTransition.From>
            <img src={duneImage.src} alt="" />
            <p class="p-5 font-medium text-black">Dry Season</p>
          </WaveTransition.From>
          <WaveTransition.To>
            <img src={emberImage.src} alt="" />
            <p class="p-5 font-medium text-white">Dry Season, playing</p>
          </WaveTransition.To>
        </WaveTransition.Content>
        <WaveTransition.Trigger id="track-button" variant="secondary">
          {isPlaying() ? "Pause" : "Play"}
        </WaveTransition.Trigger>
      </WaveTransition>
      <div class="grid justify-items-center gap-3">
        <Segment id="look" aria-label="Look" size="sm" selectedKey={look}>
          <Segment.Item id="dither">Dither</Segment.Item>
          <Segment.Item id="pixel">Pixel</Segment.Item>
          <Segment.Item id="glow">Glow</Segment.Item>
          <Segment.Item id="own">Your own</Segment.Item>
        </Segment>
        <Segment aria-label="Palette" size="sm" selectedKey={palette}>
          <Segment.Item id="spectrum">Spectrum</Segment.Item>
          <Segment.Item id="brand">Brand</Segment.Item>
          <Segment.Item id="ocean">Ocean</Segment.Item>
          <Segment.Item id="ember">Ember</Segment.Item>
          <Segment.Item id="mono">Mono</Segment.Item>
        </Segment>
        <Segment aria-label="Speed" size="sm" selectedKey={pace}>
          <Segment.Item id="0.7">Fast</Segment.Item>
          <Segment.Item id="1">Normal</Segment.Item>
          <Segment.Item id="2">Slow</Segment.Item>
        </Segment>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Track />
    </div>
  );
}
