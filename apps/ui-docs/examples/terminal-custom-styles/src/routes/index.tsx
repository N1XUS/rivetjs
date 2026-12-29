import { Terminal } from "@rivetjs/ui/terminal";

export const head = { title: "Terminal: Custom Styles" };

// #region demo
export function Styled() {
  return (
    <Terminal
      class="max-w-md border border-border shadow-none [--terminal-inset:0px] [--terminal-radius:6px]"
      command="npm test"
      duration={2800}
      output={"Reading 24 files\n24 files, 118 tests"}
      status="stopped"
    >
      <Terminal.Header class="bg-default" />
      <Terminal.Output class="bg-foreground text-sm leading-6 text-background" />
    </Terminal>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Styled />
    </div>
  );
}
