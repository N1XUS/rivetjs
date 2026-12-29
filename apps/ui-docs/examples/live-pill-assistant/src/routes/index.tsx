import { simulateVoice } from "@rivetjs/cdk/voice";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { LivePill } from "@rivetjs/ui/live-pill";
import { VoiceOrb } from "@rivetjs/ui/voice-orb";
import { Waveform } from "@rivetjs/ui/waveform";
import { TrainFront, X } from "lucide";

export const head = { title: "LivePill: Assistant" };

// #region demo
export function Assistant() {
  const scene = signal("idle");
  const seats = signal(1);
  const voice = simulateVoice();
  let timer: ReturnType<typeof setTimeout> | undefined;
  onCleanup(() => clearTimeout(timer));

  const later = (next: string, ms: number, then?: () => void) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      scene.set(next);
      then?.();
    }, ms);
  };
  // Listens, thinks, answers. A real assistant sets the scene from its own state.
  const ask = () => {
    seats.set(1);
    scene.set("listening");
    later("thinking", 2600, () => later("answer", 1600));
  };
  const stop = () => {
    clearTimeout(timer);
    scene.set("idle");
  };

  return (
    <div class="h-56 w-full max-w-sm">
      <LivePill id="assistant" aria-label="Assistant" scene={scene()} onSceneChange={(next) => scene.set(next)}>
        <LivePill.Part>
          <LivePill.Scene name="idle" label="Ask the assistant" onPress={ask} class="pr-4">
            <LivePill.Item name="orb">
              <VoiceOrb size={28} state="idle" look="glow" aria-hidden="true" />
            </LivePill.Item>
            <LivePill.Item name="text">Ask anything</LivePill.Item>
          </LivePill.Scene>

          <LivePill.Scene name="listening" label="The assistant is listening" class="w-72 justify-between p-3">
            <LivePill.Item name="orb">
              <VoiceOrb size={44} state="listening" voice={voice} look="glow" aria-hidden="true" />
            </LivePill.Item>
            <LivePill.Item name="wave" class="flex-1">
              <Waveform variant="live" state="listening" voice={voice} barCount={24} color="current" aria-hidden="true" />
            </LivePill.Item>
            <LivePill.Action name="stop" icon={<Icon icon={X} />} aria-label="Stop" onPress={stop} />
          </LivePill.Scene>

          <LivePill.Scene name="thinking" label="Looking up trains" class="flex-col gap-2 px-6 py-5">
            <LivePill.Item name="orb">
              <VoiceOrb size={96} state="thinking" look="glow" aria-hidden="true" />
            </LivePill.Item>
            <LivePill.Item name="text" class="text-muted">
              Looking up trains
            </LivePill.Item>
          </LivePill.Scene>

          <LivePill.Scene name="answer" label="Train to Lyon at 17:04 from platform 6" class="w-80 flex-col items-stretch gap-4 p-5">
            <div class="flex items-center gap-3">
              <LivePill.Item name="orb">
                <VoiceOrb size={44} state="speaking" voice={voice} look="glow" aria-hidden="true" />
              </LivePill.Item>
              <div class="flex-1">
                <LivePill.Item name="train" class="flex items-center gap-2 text-base font-medium">
                  <Icon icon={TrainFront} size={16} />
                  Lyon, 17:04
                </LivePill.Item>
                <LivePill.Item name="text" class="text-muted">
                  Platform 6, on time
                </LivePill.Item>
              </div>
              <LivePill.Item name="price" class="text-2xl leading-8 font-semibold">
                <AnimatedNumber id="price" value={seats() * 38} suffix="€" />
              </LivePill.Item>
            </div>
            <div class="flex gap-2">
              <LivePill.Action name="stop" class="flex-1" onPress={stop}>
                Done
              </LivePill.Action>
              <LivePill.Action name="add" color="accent" class="flex-1" onPress={() => seats.set(seats() + 1)}>
                Add a seat
              </LivePill.Action>
            </div>
          </LivePill.Scene>
        </LivePill.Part>
      </LivePill>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Assistant />
    </div>
  );
}
