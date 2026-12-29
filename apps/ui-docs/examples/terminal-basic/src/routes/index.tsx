import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Terminal } from "@rivetjs/ui/terminal";
import type { TerminalStatus } from "@rivetjs/ui/terminal";

export const head = { title: "Terminal: Usage" };

// #region demo
const PASSED = [
  "Reading 24 files",
  "ok  prices are never negative",
  "ok  deposit follows the rent",
  "ok  dates before today are refused",
  "ok  water is included once",
  "ok  currency stays with the price",
  "ok  a lift adds nothing to the rent",
];
const FAILED = [
  ...PASSED.slice(0, 5),
  { text: "no  15 March is a Sunday", tone: "danger" as const },
  { text: "    expected a working day", tone: "danger" as const },
];
const TITLES = { running: "Testing", passed: "Tests passed", failed: "One test failed", stopped: "Stopped" };

export function TestRun() {
  const status = signal<TerminalStatus>("passed");
  const lines = signal<typeof FAILED>(PASSED);
  const duration = signal(3100);
  let timer: ReturnType<typeof setInterval> | undefined;
  const run = (all: typeof FAILED, end: TerminalStatus) => {
    clearInterval(timer);
    const start = performance.now();
    let count = 0;
    status.set("running");
    lines.set([]);
    duration.set(0);
    timer = setInterval(() => {
      duration.set(performance.now() - start);
      if (duration() > 300 + count * 380 && count < all.length) lines.set(all.slice(0, ++count));
      else if (duration() > 300 + all.length * 380) {
        clearInterval(timer);
        status.set(end);
      }
    }, 100);
  };
  onCleanup(() => clearInterval(timer));
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <Terminal id="tests" command="npm test" defaultExpanded duration={duration()} output={lines()} status={status()} title={TITLES[status()]} />
      <div class="flex justify-center gap-2">
        <Button id="run-pass" variant="secondary" onPress={() => run(PASSED, "passed")}>
          Run the tests
        </Button>
        <Button id="run-fail" variant="tertiary" onPress={() => run(FAILED, "failed")}>
          One fails
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <TestRun />
    </div>
  );
}
