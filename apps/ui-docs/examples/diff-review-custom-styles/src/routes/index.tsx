import { DiffReview } from "@rivetjs/ui/diff-review";

import { AFTER, BEFORE } from "../rent.ts";

export const head = { title: "DiffReview: Custom Styles" };

// #region demo
export function Styled() {
  return (
    <DiffReview class="max-w-md border border-border shadow-none [--diff-review-radius:8px]" after={AFTER} before={BEFORE} file="rent.ts">
      <DiffReview.Header class="border-b border-border bg-default" />
      <DiffReview.Content>{({ line }) => <DiffReview.Line class="text-sm" line={line()} />}</DiffReview.Content>
    </DiffReview>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Styled />
    </div>
  );
}
