import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Aurora } from "@rivetjs/ui/aurora";
import { Card } from "@rivetjs/ui/card";
import { Segment } from "@rivetjs/ui/segment";

export const head = { title: "Aurora: Status" };

// #region demo
const TEXT = {
  active: "Listening",
  thinking: "Looking up flights to Lisbon",
  success: "3 flights found",
  error: "The airline did not answer. Try again in a minute.",
};

function Status() {
  const status = signal<string | null>("active");
  const current = () => (status() ?? "active") as keyof typeof TEXT;
  return (
    <div class="flex w-full max-w-md flex-col items-center gap-6">
      <Card id="answer" class="min-h-48 w-full">
        <Aurora size={0.8} status={current()} voice={simulateVoice()} />
        <Card.Header>
          <Card.Title>Travel assistant</Card.Title>
          <p id="say" role="status" class="text-sm">
            {TEXT[current()]}
          </p>
        </Card.Header>
      </Card>
      <Segment aria-label="Status" selectedKey={status} size="sm">
        <Segment.Item id="active">
          <span id="s-active">Active</span>
        </Segment.Item>
        <Segment.Item id="thinking">
          <span id="s-thinking">Thinking</span>
        </Segment.Item>
        <Segment.Item id="success">
          <span id="s-success">Success</span>
        </Segment.Item>
        <Segment.Item id="error">
          <span id="s-error">Error</span>
        </Segment.Item>
      </Segment>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Status />
    </div>
  );
}
