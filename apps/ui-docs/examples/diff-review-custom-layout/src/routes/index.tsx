import { Button } from "@rivetjs/ui/button";
import { DiffReview, useDiffReview } from "@rivetjs/ui/diff-review";

import { AFTER, BEFORE } from "../rent.ts";

export const head = { title: "DiffReview: Custom Layout" };

// #region demo
function Foot() {
  const { decideRest, left, takeBack } = useDiffReview();
  return (
    <div class="flex items-center gap-2 border-t border-separator p-3">
      <DiffReview.Count class="ms-1 flex-1" />
      <Button isDisabled={left() === 2} size="sm" variant="ghost" onPress={takeBack}>
        Take back
      </Button>
      <Button id="rest" isDisabled={left() === 0} size="sm" onPress={() => decideRest("kept")}>
        Keep the rest
      </Button>
    </div>
  );
}

export function WithFoot() {
  return (
    <DiffReview class="max-w-md" after={AFTER} before={BEFORE} file="rent.ts">
      <DiffReview.Header>
        <DiffReview.Mark />
        <DiffReview.File />
      </DiffReview.Header>
      <DiffReview.Content />
      <Foot />
    </DiffReview>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <WithFoot />
    </div>
  );
}
