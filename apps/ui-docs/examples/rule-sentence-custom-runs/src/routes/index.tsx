import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { RuleSentence } from "@rivetjs/ui/rule-sentence";
import { Check, TriangleAlert } from "lucide";

import { RUNS } from "../rule.ts";

export const head = { title: "RuleSentence: Custom Runs" };

// #region demo
export function RuleLog() {
  const runs = signal(RUNS);
  const again = (when: string) => runs.update((all) => all.map((run) => (run.when === when ? { when, text: "2 lamps to 40 %" } : run)));
  return (
    <RuleSentence id="log" class="max-w-sm" name="Evening light" parts={["When the sun sets, set the living room lamps to 40 %"]} slots={[]} runs={runs()}>
      <RuleSentence.Header />
      <RuleSentence.Sentence>
        <RuleSentence.Runs>
          {(run) => (
            <RuleSentence.Run run={run()} class="items-center">
              {(state) => (
                <>
                  <Icon class={run().isFailed ? "size-4 shrink-0 text-danger" : "size-4 shrink-0 text-muted"} icon={run().isFailed ? TriangleAlert : Check} />
                  <span class="flex min-w-0 flex-1 flex-col">{state.defaultChildren()}</span>
                  {run().isFailed ? (
                    <Button size="sm" variant="tertiary" onPress={() => again(run().when)}>
                      Again
                    </Button>
                  ) : null}
                </>
              )}
            </RuleSentence.Run>
          )}
        </RuleSentence.Runs>
      </RuleSentence.Sentence>
    </RuleSentence>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <RuleLog />
    </div>
  );
}
