import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { ChainOfThought } from "@rivetjs/ui/chain-of-thought";
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { FileText, Globe, Search } from "lucide";

export const head = { title: "ChainOfThought: Agent trace streaming" };

// #region demo
const STEPS = [
  { label: "Searched near the old port", icon: Search, now: "Searching", found: "12 found, 3 are free on Friday" },
  { label: "Opened harbour-hall.example", icon: Globe, now: "Reading", found: "80 seats, €900 for the evening" },
  { label: "Opened the-loft.example", icon: Globe, now: "Reading", found: "60 seats, a terrace, food included" },
  { label: "Wrote the shortlist", icon: FileText, now: "Writing", found: "Two venues with prices" },
];
const ANSWER = "The Loft suits you best: 60 seats, a terrace, and food is included.";

export function AgentTraceStreaming() {
  const step = signal(STEPS.length); // The one under way. A timer stands in for the agent.
  const time = signal(4600);
  const answer = signal(ANSWER);
  const isThinking = () => step() < STEPS.length;
  const run = () => {
    if (isThinking()) return;
    const start = Date.now();
    step.set(0);
    time.set(0);
    answer.set("");
    const timer = setInterval(() => {
      time.set(Date.now() - start);
      step.set(Math.min(STEPS.length, Math.floor(time() / 1150)));
      if (isThinking()) return;
      clearInterval(timer);
      setTimeout(() => answer.set(ANSWER), 1600);
    }, 100);
  };
  return (
    <div class="flex w-80 flex-col items-start gap-3">
      <ChainOfThought isStreaming={isThinking}>
        <ChainOfThought.Trigger label={isThinking() ? "Thinking" : "Found two venues in"} duration={time()} />
        <ChainOfThought.Content>
          <ChainOfThought.Steps>
            <For each={() => STEPS.slice(0, step() + 1)} by={(item) => item.label}>
              {(item, i) => (
                <ChainOfThought.Step
                  label={item().label}
                  icon={item().icon}
                  detail={step() > i() ? item().found : item().now}
                  status={step() > i() ? "complete" : "active"}
                />
              )}
            </For>
          </ChainOfThought.Steps>
        </ChainOfThought.Content>
      </ChainOfThought>
      <StreamingText class="min-h-12 text-sm leading-6" content={answer} isStreaming={isThinking} showCaret={false} />
      <Button size="sm" variant="secondary" isDisabled={isThinking} onPress={() => run()}>
        Ask again
      </Button>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-6 pt-12 [:where(&>*)]:max-w-full">
      <AgentTraceStreaming />
    </div>
  );
}
