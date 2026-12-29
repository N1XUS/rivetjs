import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Terminal } from "@rivetjs/ui/terminal";

export const head = { title: "Terminal: Controlled" };

// #region demo
export function Controlled() {
  const isOpen = signal(false);
  return (
    <div class="flex w-full max-w-md flex-col gap-4">
      <Terminal
        command="npm run build"
        duration={8400}
        isExpanded={isOpen}
        output={"Reading 312 files\nWriting 48 pages\n48 pages, 1.2 MB"}
        status="passed"
        title="Site built"
      />
      <Button id="toggle" class="self-center" variant="secondary" onPress={() => isOpen.set(!isOpen())}>
        {isOpen() ? "Hide the output" : "Show the output"}
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Controlled />
    </div>
  );
}
