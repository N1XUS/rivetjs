import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";
import { Check, Circle, Frown, Heart, Smile, Star, TriangleAlert, Zap } from "lucide";

export const head = { title: "VoiceOrb: Shapes" };

// #region demo
const MOODS = [
  { shape: "circle", icon: Circle, name: "Calm" },
  { shape: "smile", icon: Smile, name: "Happy" },
  { shape: "sad", icon: Frown, name: "Sorry" },
  { shape: "heart", icon: Heart, name: "Thankful" },
  { shape: "star", icon: Star, name: "Well done" },
  { shape: "triangle", icon: TriangleAlert, name: "Careful" },
  { shape: "bolt", icon: Zap, name: "Quick" },
  { shape: "check", icon: Check, name: "Done" },
];

function Shapes() {
  const shape = signal("circle");
  const look = signal<string | null>("glow");
  const mood = () => MOODS.find((each) => each.shape === shape())!.name.toLowerCase();
  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-8">
      <VoiceOrb
        id="orb"
        look={look() as "glow" | "dither" | "pixel"}
        size={280}
        state="speaking"
        shape={shape()}
        label={`Assistant sounds ${mood()}`}
        voice={simulateVoice()}
      />
      <div role="group" aria-label="Mood" class="flex flex-wrap justify-center gap-2">
        <For each={MOODS} by={(each) => each.shape}>
          {(each) => (
            <Button
              id={each().shape}
              size="sm"
              variant={shape() === each().shape ? "primary" : "tertiary"}
              aria-pressed={shape() === each().shape}
              onPress={() => shape.set(each().shape)}
            >
              <Icon icon={each().icon} size={16} />
              {each().name}
            </Button>
          )}
        </For>
      </div>
      <Segment aria-label="Look" size="sm" selectedKey={look}>
        <Segment.Item id="glow">Soft</Segment.Item>
        <Segment.Item id="dither">
          <span id="dither">Dots</span>
        </Segment.Item>
        <Segment.Item id="pixel">
          <span id="pixel">Pixels</span>
        </Segment.Item>
      </Segment>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Shapes />
    </div>
  );
}
