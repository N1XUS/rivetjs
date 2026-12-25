import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { DotMatrix } from "@rivetjs/ui/dot-matrix";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "DotMatrix: Motion" };

// #region demo
type Motion = "voice" | "pulse" | "rotate" | "none";

function Motions() {
  const motion = signal<string | null>("voice");
  const isPaused = signal(false);
  return (
    <div class="flex w-full max-w-md flex-col items-center gap-6">
      <Card id="sync" class="min-h-48 w-full">
        <DotMatrix motion={(motion() ?? "voice") as Motion} isPaused={isPaused()} voice={simulateVoice()} palette="brand" />
        <Card.Header>
          <Card.Title>Syncing 1,204 photos</Card.Title>
          <Card.Description>You can close this window. The upload goes on.</Card.Description>
        </Card.Header>
      </Card>
      <div class="flex flex-wrap items-center justify-center gap-3">
        <Segment aria-label="Motion" selectedKey={motion} size="sm">
          <Segment.Item id="voice">
            <span id="m-voice">Voice</span>
          </Segment.Item>
          <Segment.Item id="pulse">
            <span id="m-pulse">Pulse</span>
          </Segment.Item>
          <Segment.Item id="rotate">
            <span id="m-rotate">Rotate</span>
          </Segment.Item>
          <Segment.Item id="none">
            <span id="m-none">None</span>
          </Segment.Item>
        </Segment>
        <Button id="pause" size="sm" variant="secondary" onPress={() => isPaused.set(!isPaused())}>
          {isPaused() ? "Play" : "Pause"}
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Motions />
    </div>
  );
}
