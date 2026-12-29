import { highlight } from "@rivetjs/cdk/highlight";
import type { CodeTokenType } from "@rivetjs/cdk/highlight";
import { DiffReview } from "@rivetjs/ui/diff-review";

import { AFTER, BEFORE } from "../rent.ts";

export const head = { title: "DiffReview: Custom Line" };

// #region demo

const COLOURS: Partial<Record<CodeTokenType, string>> = {
  keyword: "text-accent-soft-foreground",
  string: "text-success-soft-foreground",
  number: "text-warning-soft-foreground",
};

export function Coloured() {
  return (
    <DiffReview class="max-w-md" after={AFTER} before={BEFORE} file="rent.ts">
      <DiffReview.Header />
      <DiffReview.Content>
        {({ line }) => (
          <DiffReview.Line line={line()}>
            {highlight(line().text, "ts").map((token) => (
              <span class={COLOURS[token.type]}>{token.value}</span>
            ))}
          </DiffReview.Line>
        )}
      </DiffReview.Content>
    </DiffReview>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Coloured />
    </div>
  );
}
