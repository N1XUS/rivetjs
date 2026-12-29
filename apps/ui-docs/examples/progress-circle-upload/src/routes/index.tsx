import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Label } from "@rivetjs/ui/label";
import { Meter } from "@rivetjs/ui/meter";
import { ProgressBar } from "@rivetjs/ui/progress-bar";
import { ProgressCircle } from "@rivetjs/ui/progress-circle";
import { TextSwap } from "@rivetjs/ui/text-swap";

export const head = { title: "ProgressCircle: Upload That Fails and Goes On" };

// #region demo
const SIZE = 382;
// Lumps, as a real connection sends them: [percent, milliseconds until then].
const LUMPS = [
  [18, 1200],
  [31, 520],
  [56, 700],
  [60, 380],
  [84, 900],
  [100, 560],
] as const;

type State = "idle" | "waiting" | "running" | "failed" | "done";
const ACTION: Record<State, string> = { idle: "Upload", waiting: "Stop", running: "Stop", failed: "Try again", done: "Again" };

export function UploadThatGoesOn() {
  const state = signal<State>("idle");
  const sent = signal(0);
  const used = signal(61);
  const timers: ReturnType<typeof setTimeout>[] = [];
  let tries = 0;

  const words = () => {
    if (state() === "waiting") return "Waiting for the server";
    if (state() === "running") return `Uploading ${SIZE} MB`;
    if (state() === "failed") return "Connection lost";
    return state() === "done" ? `${SIZE} MB, done` : `${SIZE} MB`;
  };
  const stop = () => timers.splice(0).forEach(clearTimeout);
  onCleanup(stop);

  const start = (from: number) => {
    sent.set(from);
    state.set("waiting");
    const isLast = ++tries % 2 === 0;
    let at = 0;
    for (const [percent, ms] of LUMPS) {
      if (percent <= from) continue;
      at += at ? ms : 1200;
      timers.push(setTimeout(() => (state.set("running"), sent.set(percent)), at));
      if (!isLast && percent === 56) return void timers.push(setTimeout(() => state.set("failed"), at + 900));
    }
    // The last lump is there. The server says so a moment later.
    timers.push(setTimeout(() => (state.set("done"), used.set(used() + 1)), at + 700));
  };
  const act = () => {
    const now = state();
    stop();
    if (now === "waiting" || now === "running") {
      sent.set(0);
      state.set("idle");
    } else start(now === "failed" ? sent() : 0);
  };

  return (
    <div class="grid w-80 gap-5 text-sm">
      <div class="grid gap-3">
        <div class="flex items-center gap-3">
          <ProgressCircle
            id="ring"
            aria-label="Regatta day 2.mov"
            class="[--progress-circle-size:2.75rem]"
            formatOptions={{ maximumFractionDigits: 0 }}
            isFailed={state() === "failed"}
            isIndeterminate={state() === "waiting"}
            value={sent()}
          >
            <ProgressCircle.Track>
              <ProgressCircle.TrackCircle />
              <ProgressCircle.FillCircle />
              <ProgressCircle.Check />
            </ProgressCircle.Track>
            <ProgressCircle.Output />
          </ProgressCircle>
          <div class="grid flex-1">
            <span class="font-medium">Regatta day 2.mov</span>
            <TextSwap class={state() === "failed" ? "text-danger-soft-foreground" : "text-muted"}>{words()}</TextSwap>
          </div>
          <Button id="action" class="w-24" size="sm" variant="secondary" onPress={act}>
            <TextSwap>{ACTION[state()]}</TextSwap>
          </Button>
        </div>
        <ProgressBar aria-label="Upload" isFailed={state() === "failed"} isIndeterminate={state() === "waiting"} value={sent()}>
          <Label>Upload</Label>
          <ProgressBar.Output />
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      </div>
      <Meter id="storage" formatOptions={{ style: "unit", unit: "gigabyte" }} value={used()}>
        <Label>Storage</Label>
        <Meter.Output />
        <Meter.Track>
          <Meter.Fill />
        </Meter.Track>
      </Meter>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <UploadThatGoesOn />
    </div>
  );
}
