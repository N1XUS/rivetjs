import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { LivePill } from "@rivetjs/ui/live-pill";
import { Waveform } from "@rivetjs/ui/waveform";
import { Pause, Play, SkipBack, SkipForward, Timer, X } from "lucide";

import coverImage from "../assets/cover-tide.jpg?image";

export const head = { title: "LivePill: Pull, and two at once" };

// #region demo
export function TwoAtOnce() {
  const scene = signal("music");
  const isPlaying = signal(true);
  const left = signal(252);
  const time = () => `${Math.floor(left() / 60)}:${String(left() % 60).padStart(2, "0")}`;
  let clock: ReturnType<typeof setInterval> | undefined;
  const startTimer = () => {
    clearInterval(clock);
    left.set(252);
    clock = setInterval(() => left.set(Math.max(0, left() - 1)), 1000);
    scene.set("both");
  };
  const stopTimer = () => {
    clearInterval(clock);
    scene.set("music");
  };
  onCleanup(() => clearInterval(clock));

  return (
    <div class="flex w-full max-w-sm flex-col items-center gap-6">
      <div class="h-60 w-full">
        <LivePill id="two" aria-label="Running now" scene={scene}>
          <LivePill.Part id="song" pull={scene() === "music" || scene() === "alone" ? { from: "music", to: "alone" } : { from: "both", to: "song" }}>
            <LivePill.Scene
              name="music both timer"
              label="Playing Harbour by Tidewater"
              pressLabel="Show the player"
              class="w-36 justify-between pe-3.5"
              onPress={() => scene.set(scene() === "music" ? "alone" : "song")}
            >
              <LivePill.Item name="cover" class="size-7 overflow-hidden rounded-full">
                <img src={coverImage.src} alt="" class="size-full object-cover" />
              </LivePill.Item>
              <LivePill.Item name="wave">
                <Waveform variant="live" size="sm" barCount={5} color="current" state={isPlaying() ? "playing" : "idle"} aria-hidden="true" class="w-6" />
              </LivePill.Item>
            </LivePill.Scene>

            <LivePill.Scene
              name="song alone"
              label="Player"
              pressLabel="Hide the player"
              class="w-80 flex-col items-stretch gap-4 p-5"
              onPress={() => scene.set(scene() === "alone" ? "music" : "both")}
            >
              <div class="flex items-center gap-4">
                <LivePill.Item name="cover" class="size-16 overflow-hidden rounded-2xl">
                  <img src={coverImage.src} alt="" class="size-full object-cover" />
                </LivePill.Item>
                <div class="flex-1">
                  <LivePill.Item name="title" class="text-base font-medium">
                    Harbour
                  </LivePill.Item>
                  <LivePill.Item name="artist" class="text-muted">
                    Tidewater
                  </LivePill.Item>
                </div>
                <LivePill.Item name="wave">
                  <Waveform variant="live" size="sm" barCount={5} color="current" state={isPlaying() ? "playing" : "idle"} aria-hidden="true" class="w-6" />
                </LivePill.Item>
              </div>
              <div class="flex justify-center gap-4">
                <LivePill.Action name="back" icon={<Icon icon={SkipBack} />} aria-label="Previous song" />
                <LivePill.Action
                  name="play"
                  class="w-24"
                  icon={isPlaying() ? <Icon icon={Pause} /> : <Icon icon={Play} />}
                  aria-label={isPlaying() ? "Pause" : "Play"}
                  onPress={() => isPlaying.set(!isPlaying())}
                />
                <LivePill.Action name="next" icon={<Icon icon={SkipForward} />} aria-label="Next song" />
              </div>
            </LivePill.Scene>
          </LivePill.Part>

          <LivePill.Part id="egg" pull={{ from: "both", to: "timer" }}>
            <LivePill.Scene name="both song" label="Timer running" to="timer" pressLabel="Show the timer" class="justify-center px-3">
              <LivePill.Item name="time" class="font-medium text-warning tabular-nums">
                {time()}
              </LivePill.Item>
            </LivePill.Scene>

            <LivePill.Scene name="timer" label="Pasta timer" to="both" pressLabel="Hide the timer" class="w-80 gap-4 p-4">
              <LivePill.Item name="icon" class="text-warning">
                <Icon icon={Timer} size={24} />
              </LivePill.Item>
              <div class="flex-1">
                <LivePill.Item name="time" class="text-2xl leading-8 font-semibold text-warning tabular-nums">
                  {time()}
                </LivePill.Item>
                <LivePill.Item name="what" class="text-muted">
                  Pasta
                </LivePill.Item>
              </div>
              <LivePill.Action name="stop" icon={<Icon icon={X} />} aria-label="Stop the timer" onPress={stopTimer} />
            </LivePill.Scene>
          </LivePill.Part>
        </LivePill>
      </div>
      <Button id="start-timer" variant="secondary" isDisabled={scene() !== "music" && scene() !== "alone"} onPress={startTimer}>
        Start a timer
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <TwoAtOnce />
    </div>
  );
}
