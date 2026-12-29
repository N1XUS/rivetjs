import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Terminal } from "@rivetjs/ui/terminal";
import { RotateCcw, Server } from "lucide";

export const head = { title: "Terminal: Custom Layout" };

// #region demo
export function Deploy() {
  return (
    <Terminal
      class="max-w-md"
      command="deploy --to production"
      duration={12_600}
      output={"Copying 48 pages\nWaiting for the first answer\n\x1b[31mNo answer after 10 s"}
      status="failed"
      title="Could not publish"
    >
      <Terminal.Header>
        <span class="flex min-w-0 flex-1 flex-col">
          <Terminal.Title />
          <span class="flex items-center gap-1 text-[13px] leading-[18px] text-muted">
            <Icon icon={Server} size={13} />
            Server 2
          </span>
        </span>
        <Terminal.Mark />
      </Terminal.Header>
      <Terminal.Output />
      <div class="flex items-center justify-between px-3 pb-3 ps-4">
        <Terminal.Duration />
        <Button id="again" size="sm" variant="tertiary">
          <Icon icon={RotateCcw} />
          Publish again
        </Button>
      </div>
    </Terminal>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Deploy />
    </div>
  );
}
