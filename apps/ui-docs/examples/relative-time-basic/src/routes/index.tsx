import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { RelativeTime } from "@rivetjs/ui/relative-time";

export const head = { title: "RelativeTime: Usage" };

// #region demo
/** This page is built ahead of time, so the demo moves its dates next to today. Your loader sends `now` instead. */
function demoClock() {
  const now = signal(Date.UTC(2026, 11, 23, 12));
  clientEffect(() => void now.set(Date.now()), { when: "visible" });
  return now;
}

const MINUTE = 60_000;
const ROWS = [
  { label: "Last saved", offset: -8_000 },
  { label: "Last deploy", offset: -47 * MINUTE },
  { label: "Next backup", offset: 200 * MINUTE },
  { label: "Certificate renewed", offset: -26 * 24 * 60 * MINUTE },
];

function Status() {
  const now = demoClock();
  return (
    <dl class="grid w-full max-w-xs gap-3 text-sm">
      {ROWS.map((row) => (
        <div class="flex justify-between gap-4">
          <dt class="text-muted">{row.label}</dt>
          <dd class="font-medium">
            <RelativeTime date={now() + row.offset} now={now()} />
          </dd>
        </div>
      ))}
    </dl>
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
