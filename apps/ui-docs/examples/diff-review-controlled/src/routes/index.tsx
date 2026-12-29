import { decideAll, diffLines, resolveDiff } from "@rivetjs/cdk/diff-review";
import type { DiffDecisions } from "@rivetjs/cdk/diff-review";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { DiffReview } from "@rivetjs/ui/diff-review";

import { AFTER, BEFORE } from "../rent.ts";

export const head = { title: "DiffReview: Controlled" };

// #region demo
const PARTS = diffLines(BEFORE, AFTER);

export function KeepAll() {
  const decisions = signal<DiffDecisions>({});
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <div class="flex justify-center gap-2">
        <Button id="keep-all" size="sm" onPress={() => decisions.set(decideAll(PARTS, "kept"))}>
          Keep all
        </Button>
        <Button size="sm" variant="tertiary" onPress={() => decisions.set({})}>
          Start over
        </Button>
      </div>
      <DiffReview decisions={decisions} file="rent.ts" parts={PARTS} />
      <pre id="result" class="m-0 overflow-auto px-4 font-mono text-xs leading-5 text-muted">
        {resolveDiff(PARTS, decisions())}
      </pre>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <KeepAll />
    </div>
  );
}
