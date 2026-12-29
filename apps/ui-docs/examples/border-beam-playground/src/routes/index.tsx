import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { signal, type Signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { BorderBeam } from "@rivetjs/ui/border-beam";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { Chip } from "@rivetjs/ui/chip";
import { Label } from "@rivetjs/ui/label";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { Segment } from "@rivetjs/ui/segment";
import { Slider } from "@rivetjs/ui/slider";
import { SpeechInput } from "@rivetjs/ui/speech-input";
import { Switch } from "@rivetjs/ui/switch";
import { Plus } from "lucide";

export const head = { title: "BorderBeam: Playground" };

// #region demo
const HOSTS = { card: "Card", composer: "AI composer", voice: "Voice input", avatar: "Avatar", button: "Button", chip: "Chip" };
const LOOKS = { dither: "Dither", pixel: "Pixel", glow: "Glow" };
const MOTIONS = { rotate: "Rotate", pulse: "Pulse", voice: "Voice", none: "Still" };
const STATUSES = { active: "Active", thinking: "Thinking", success: "Success", error: "Error" };
const PALETTES = { spectrum: "Spectrum", brand: "Brand", ocean: "Ocean", ember: "Ember", mono: "Mono", own: "Teal + coral" };

/** A made-up voice, so the page never asks for a microphone. */
const voice = simulateVoice();

interface ChoiceProps<T extends string> {
  id: string;
  label: string;
  options: Record<T, string>;
  value: Signal<T>;
}

function Choice<T extends string>(props: ChoiceProps<T>) {
  return (
    <div class="grid justify-items-start gap-1.5">
      <span class="text-sm font-medium">{props.label}</span>
      <Segment
        id={props.id}
        aria-label={props.label}
        size="sm"
        class="max-w-full flex-wrap"
        selectedKey={props.value()}
        onSelectionChange={(key) => props.value.set(key as T)}
      >
        {Object.entries<string>(props.options).map(([key, text]) => (
          <Segment.Item id={key}>{text}</Segment.Item>
        ))}
      </Segment>
    </div>
  );
}

function Factor(props: { label: string; value: Signal<number>; max: number }) {
  return (
    <Slider class="w-full" minValue={0.25} maxValue={props.max} step={0.25} value={props.value}>
      <Label>{props.label}</Label>
      <Slider.Output />
      <Slider.Track>
        <Slider.Fill />
        <Slider.Thumb />
      </Slider.Track>
    </Slider>
  );
}

function Toggle(props: { label: string; value: Signal<boolean> }) {
  return (
    <Switch isSelected={props.value}>
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        {props.label}
      </Switch.Content>
    </Switch>
  );
}

function Playground() {
  const host = signal<keyof typeof HOSTS>("composer");
  const look = signal<keyof typeof LOOKS>("dither");
  const motion = signal<keyof typeof MOTIONS>("rotate");
  const palette = signal<keyof typeof PALETTES>("spectrum");
  const status = signal<keyof typeof STATUSES>("active");
  const size = signal(1);
  const speed = signal(1);
  const dotSize = signal(1);
  const active = signal(true);
  const paused = signal(false);

  const Beam = (props: { class?: string; scale?: number }) => (
    <BorderBeam
      class={props.class}
      look={look()}
      motion={motion()}
      palette={palette() === "own" ? ["teal", "coral"] : (palette() as "spectrum")}
      status={status()}
      size={size() * (props.scale ?? 1)}
      speed={speed()}
      dotSize={dotSize()}
      isActive={active()}
      isPaused={paused()}
      voice={voice}
    />
  );

  return (
    <div class="grid w-full max-w-5xl gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-center">
      <div id="stage" class="grid min-h-64 place-items-center">
        {host() === "card" ? (
          <Card data-host="card" class="w-full max-w-sm">
            <Beam />
            <Card.Header>
              <Card.Title>Tonight’s backup</Card.Title>
              <Card.Description>Copying 214 GB to Frankfurt. You can close this page, the copy goes on.</Card.Description>
            </Card.Header>
          </Card>
        ) : host() === "composer" ? (
          <PromptInput data-host="composer" class="w-full max-w-lg">
            <PromptInput.Shell>
              <Beam />
              <PromptInput.Content>
                <PromptInput.TextArea aria-label="Message" placeholder="Plan a weekend in Lviv" />
              </PromptInput.Content>
              <PromptInput.Toolbar>
                <PromptInput.ToolbarStart>
                  <PromptInput.Action aria-label="Add files" tooltip="Add files">
                    <Icon icon={Plus} size={16} />
                  </PromptInput.Action>
                </PromptInput.ToolbarStart>
                <PromptInput.ToolbarEnd>
                  <PromptInput.Send />
                </PromptInput.ToolbarEnd>
              </PromptInput.Toolbar>
            </PromptInput.Shell>
          </PromptInput>
        ) : host() === "voice" ? (
          <SpeechInput
            data-host="voice"
            class="w-full max-w-sm"
            voice={voice}
            getStream={() => Promise.resolve(null)}
            onTranscribe={() => Promise.resolve("Plan a weekend in Lviv")}
          >
            <SpeechInput.Bar>
              <Beam scale={0.7} />
              <SpeechInput.Trigger />
              <SpeechInput.CancelButton />
              <SpeechInput.Label />
              <SpeechInput.Waveform />
              <SpeechInput.Timer />
              <SpeechInput.ConfirmButton />
            </SpeechInput.Bar>
          </SpeechInput>
        ) : host() === "avatar" ? (
          <Avatar data-host="avatar" class="size-24">
            <Avatar.Fallback class="text-2xl">MK</Avatar.Fallback>
            <Beam class="z-1" scale={0.7} />
          </Avatar>
        ) : host() === "button" ? (
          <Button data-host="button" size="lg" variant="outline">
            <Beam scale={0.6} />
            See the new plan
          </Button>
        ) : (
          <Chip data-host="chip" size="lg">
            <Beam scale={0.4} />
            Live now
          </Chip>
        )}
      </div>
      <Card class="grid gap-4">
        <Choice id="host" label="Host" options={HOSTS} value={host} />
        <Choice id="look" label="Look" options={LOOKS} value={look} />
        <Choice id="motion" label="Motion" options={MOTIONS} value={motion} />
        <Choice id="palette" label="Palette" options={PALETTES} value={palette} />
        <Choice id="status" label="Status" options={STATUSES} value={status} />
        <Factor label="Size" value={size} max={2} />
        <Factor label="Speed" value={speed} max={3} />
        <Factor label="Dot size" value={dotSize} max={3} />
        <div class="flex flex-wrap gap-6">
          <Toggle label="Active" value={active} />
          <Toggle label="Pause the motion" value={paused} />
        </div>
      </Card>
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
