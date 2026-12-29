import { Terminal } from "@rivetjs/ui/terminal";

export const head = { title: "Terminal: Custom Line" };

// #region demo
const OUTPUT =
  "Reading 24 files\n\x1b[32mok\x1b[0m  prices are never negative\n\x1b[32mok\x1b[0m  deposit follows the rent\n\x1b[31mno  15 March is a Sunday\n    expected a working day";

export function Numbered() {
  return (
    <Terminal class="max-w-md" command="npm test" duration={2800} output={OUTPUT} status="failed" title="One test failed">
      <Terminal.Header />
      <Terminal.Output>
        {({ line, number }) => (
          <div class="flex gap-3">
            <span class="w-5 shrink-0 text-end opacity-60 select-none" data-number>
              {number()}
            </span>
            <Terminal.Line line={line()} />
          </div>
        )}
      </Terminal.Output>
    </Terminal>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Numbered />
    </div>
  );
}
