import type { OrbPoint, OrbShape, OrbStroke } from "@rivetjs/cdk/effects/orb-shapes";
import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { TextArea } from "@rivetjs/ui/textarea";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";
import { Cat, Check, CloudRain, Pencil } from "lucide";

export const head = { title: "VoiceOrb: Your Own Shape" };

// #region demo
/** An icon of lucide as the text of its SVG elements. */
const toSvg = (icon: typeof Cat) =>
  icon
    .map(
      ([tag, attributes]) =>
        `<${tag} ${Object.entries(attributes)
          .map(([name, value]) => `${name}="${value}"`)
          .join(" ")}/>`,
    )
    .join("");
const toPath = ({ points }: OrbStroke) => `M${points.map((point) => point.map((n) => n.toFixed(1)).join(" ")).join("L")}`;

function Draw() {
  const shape = signal<OrbShape>("circle");
  const strokes = signal<OrbStroke[]>([]);
  const isDrawing = signal(false);
  let points: OrbPoint[] = [];

  /** A place on the paper, which is 100 units wide. */
  const at = (event: PointerEvent): OrbPoint => {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * 100, ((event.clientY - box.top) / box.height) * 100];
  };
  const start = (event: PointerEvent) => {
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    points = [at(event)];
    strokes.set([...strokes(), { points }]);
  };
  const draw = (event: PointerEvent) => {
    if (!points.length) return;
    points = [...points, at(event)];
    strokes.set([...strokes().slice(0, -1), { points }]);
  };
  const toggle = () => {
    if (isDrawing() && strokes().length) shape.set({ strokes: strokes(), move: (time) => ({ rotate: 0.05 * Math.sin(time * 1.3) }) });
    strokes.set([]);
    isDrawing.set(!isDrawing());
  };

  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6">
      <div class="relative size-70">
        <VoiceOrb id="orb" look="glow" size={280} state="speaking" shape={shape()} class={isDrawing() ? "opacity-0" : ""} voice={simulateVoice()} />
        <Show when={isDrawing()}>
          <svg
            id="paper"
            viewBox="0 0 100 100"
            aria-label="Paper to draw on"
            class="absolute inset-0 size-full cursor-crosshair touch-none rounded-3xl bg-surface-secondary"
            onPointerDown={start}
            onPointerMove={draw}
            onPointerUp={() => (points = [])}
            onPointerCancel={() => (points = [])}
          >
            <For each={strokes()} by={(_, i) => i}>
              {(stroke) => <path d={toPath(stroke())} fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />}
            </For>
          </svg>
        </Show>
      </div>
      <p role="status" class="min-h-12 text-center text-sm text-balance text-muted">
        {isDrawing() ? "First the outline, then eyes, a mouth, anything. Then press Use it." : "Pick an icon, draw, or paste an SVG."}
      </p>
      <div class="flex flex-wrap justify-center gap-2">
        <Button id="draw" variant={isDrawing() ? "primary" : "tertiary"} onPress={toggle}>
          {isDrawing() ? <Icon icon={Check} size={16} /> : <Icon icon={Pencil} size={16} />}
          {isDrawing() ? "Use it" : "Draw"}
        </Button>
        <Button id="cat" variant="tertiary" isDisabled={isDrawing()} onPress={() => shape.set(toSvg(Cat))}>
          <Icon icon={Cat} size={16} />
          Cat
        </Button>
        <Button id="rain" variant="tertiary" isDisabled={isDrawing()} onPress={() => shape.set(toSvg(CloudRain))}>
          <Icon icon={CloudRain} size={16} />
          Rain
        </Button>
      </div>
      <TextArea
        id="svg"
        aria-label="SVG or path"
        placeholder="Paste an SVG or a path"
        class="w-full"
        onInput={(event: InputEvent) => shape.set((event.target as HTMLTextAreaElement).value.trim() || "circle")}
      />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Draw />
    </div>
  );
}
