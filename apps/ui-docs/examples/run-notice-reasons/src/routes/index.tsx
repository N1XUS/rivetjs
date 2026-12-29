import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { RunNotice } from "@rivetjs/ui/run-notice";
import type { RunNoticeReason } from "@rivetjs/ui/run-notice";

export const head = { title: "RunNotice: Reasons" };

// #region demo
const REASONS: [RunNoticeReason, string][] = [
  ["stopped", "Stopped"],
  ["offline", "Offline"],
  ["restored", "Back again"],
  ["limit", "Limit"],
  ["failed", "Failed"],
];

export function Reasons() {
  const reason = signal<RunNoticeReason>("offline");
  return (
    <div class="flex w-full max-w-md flex-col gap-6">
      <RunNotice actionLabel={reason() === "limit" ? "Use Quick" : undefined} reason={reason()} until="14:05" />
      <div class="flex flex-wrap justify-center gap-2">
        {REASONS.map(([id, name]) => (
          <Button id={id} size="sm" variant="tertiary" onPress={() => reason.set(id)}>
            {name}
          </Button>
        ))}
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Reasons />
    </div>
  );
}
