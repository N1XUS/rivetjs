import { openMicrophone, simulateVoice } from "@rivetjs/cdk/voice";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Segment } from "@rivetjs/ui/segment";
import { Waveform } from "@rivetjs/ui/waveform";
import type { WaveformState } from "@rivetjs/ui/waveform";

export const head = { title: "Waveform: Live voice" };

// #region demo
const madeUp = simulateVoice();

export function LiveVoice() {
  const state = signal<WaveformState>("listening");
  const stream = signal<MediaStream | undefined>(undefined);
  const note = signal("The voice is made up.");
  const isAsking = signal(false);
  let isGone = false;
  let close = () => {};
  onCleanup(() => {
    isGone = true;
    close();
  });
  const toggleMicrophone = async () => {
    if (stream()) {
      stream.set(undefined);
      close();
      note.set("The voice is made up.");
      return;
    }
    isAsking.set(true);
    try {
      const microphone = await openMicrophone();
      // The page may have gone while the browser asked.
      if (isGone) return microphone.stop();
      close = microphone.stop;
      stream.set(microphone.stream);
      state.set("listening");
      note.set("This is you. The sound stays on this page.");
    } catch {
      note.set("The microphone is not available. Check the permission in your browser.");
    } finally {
      isAsking.set(false);
    }
  };
  return (
    <div class="flex w-full max-w-md flex-col items-center gap-4">
      <Waveform variant="live" size="lg" class="w-full" barCount={74} state={state()} stream={stream()} voice={stream() ? undefined : madeUp} />
      <Segment aria-label="State" size="sm" selectedKey={state()} onSelectionChange={(key) => state.set(key as WaveformState)}>
        <Segment.Item id="idle">Idle</Segment.Item>
        <Segment.Item id="listening">Listening</Segment.Item>
        <Segment.Item id="processing">Processing</Segment.Item>
        <Segment.Item id="muted">Muted</Segment.Item>
      </Segment>
      <div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        <Button size="sm" variant="secondary" isPending={isAsking()} onPress={toggleMicrophone}>
          {stream() ? "Stop my microphone" : "Use my microphone"}
        </Button>
        <p class="text-sm text-muted" role="status">
          {note()}
        </p>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <LiveVoice />
    </div>
  );
}
