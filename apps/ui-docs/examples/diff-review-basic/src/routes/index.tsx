import { DiffReview } from "@rivetjs/ui/diff-review";

import { AFTER, BEFORE } from "../rent.ts";

export const head = { title: "DiffReview: Usage" };

// #region demo
export function RentFile() {
  return <DiffReview class="max-w-md" after={AFTER} before={BEFORE} file="rent.ts" />;
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <RentFile />
    </div>
  );
}
