import { Button } from "@rivetjs/ui/button";
import { RunNotice } from "@rivetjs/ui/run-notice";

export const head = { title: "RunNotice: Custom Layout" };

// #region demo
export function OwnLine() {
  return (
    <div class="w-full max-w-md">
      <RunNotice reason="failed">
        <RunNotice.Mark />
        <RunNotice.Text>Something broke. The answer is saved up to here.</RunNotice.Text>
        <Button id="report" size="sm" variant="ghost">
          Report
        </Button>
        <RunNotice.Action />
      </RunNotice>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <OwnLine />
    </div>
  );
}
