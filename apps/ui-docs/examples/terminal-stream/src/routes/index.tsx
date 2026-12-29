import { EMPTY_OUTPUT, streamOutput } from "@rivetjs/cdk/terminal";
import type { TerminalOutput } from "@rivetjs/cdk/terminal";
import { onCleanup, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Terminal } from "@rivetjs/ui/terminal";
import type { TerminalStatus } from "@rivetjs/ui/terminal";

import { openStream } from "../stream.ts";

export const head = { title: "Terminal: From a Stream" };

// #region demo
export function Install() {
  const output = signal<TerminalOutput>(EMPTY_OUTPUT);
  const status = signal<TerminalStatus>("stopped");
  let run: AbortController | undefined;
  const start = async () => {
    run?.abort();
    const { signal: aborted } = (run = new AbortController());
    output.set(EMPTY_OUTPUT);
    status.set("running");
    // In an app: (await fetch("/api/run", { method: "POST", signal: aborted })).body
    await streamOutput(output, openStream(), { signal: aborted, maxLines: 2000 });
    if (run.signal === aborted) status.set(aborted.aborted ? "stopped" : "passed");
  };
  onCleanup(() => run?.abort());
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <Terminal
        id="stream"
        command="npm install"
        isAutoFolding={false}
        output={output()}
        status={status()}
        title={output().lines.length ? undefined : "Not started"}
      />
      <Button id="install" class="self-center" variant="secondary" onPress={() => (status() === "running" ? run?.abort() : void start())}>
        {status() === "running" ? "Stop" : "Install"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Install />
    </div>
  );
}
