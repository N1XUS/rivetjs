import { streamedData } from "@rivetjs/cdk/streamed-data";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { askEmail, type Email } from "../ask.ts";

export const head = { title: "Streamed data: Email" };

// #region demo
function EmailTool() {
  const email = streamedData<Email>();
  const isSent = signal(false);
  const isRunning = () => email.state() === "streaming";
  const write = () => {
    isSent.set(false);
    email.follow(askEmail);
  };
  return (
    <Card class="min-h-72 w-full max-w-md">
      <Card.Header>
        <Card.Title>Send an email</Card.Title>
      </Card.Header>
      <Card.Content>
        <dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
          <dt class="text-muted">To</dt>
          <dd>{email.value("to")}</dd>
          <dt class="text-muted">Subject</dt>
          <dd>{email.value("subject")}</dd>
        </dl>
        <StreamingText class="mt-3 text-sm" isStreaming={isRunning()} content={email.value("body") ?? ""} />
      </Card.Content>
      <Card.Footer class="mt-auto gap-2">
        {/* Half an address is an address too: nothing can be sent before the last field is finished. */}
        <Button isDisabled={!email.isComplete() || isSent()} onPress={() => isSent.set(true)}>
          {isSent() ? "Sent" : "Send"}
        </Button>
        <Button variant="secondary" isDisabled={isRunning()} onPress={write}>
          {email.state() === "idle" ? "Write it" : "Write it again"}
        </Button>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <EmailTool />
    </div>
  );
}
