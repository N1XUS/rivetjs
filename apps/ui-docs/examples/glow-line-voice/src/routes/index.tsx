import { simulateVoice } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { GlowLine } from "@rivetjs/ui/glow-line";
import { Mic, Pause } from "lucide";

export const head = { title: "GlowLine: Voice" };

// #region demo
function RecordingBar() {
  const isRecording = signal(true);
  return (
    <Card id="rec" class="w-full max-w-md flex-row items-center gap-3">
      <GlowLine motion="voice" voice={simulateVoice()} isActive={isRecording()} />
      <Button
        id="record"
        isIconOnly
        variant="secondary"
        aria-label={isRecording() ? "Pause recording" : "Resume recording"}
        onPress={() => isRecording.set(!isRecording())}
      >
        {isRecording() ? <Icon icon={Pause} size={16} /> : <Icon icon={Mic} size={16} />}
      </Button>
      <div class="grid">
        <span class="text-sm font-medium">Interview with Tomas</span>
        <span id="rec-status" role="status" class="text-sm text-muted">
          {isRecording() ? "Recording" : "Paused"}
        </span>
      </div>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <RecordingBar />
    </div>
  );
}
