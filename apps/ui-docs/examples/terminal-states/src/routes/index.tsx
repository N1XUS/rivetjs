import { Terminal } from "@rivetjs/ui/terminal";

export const head = { title: "Terminal: States" };

// #region demo
export function States() {
  return (
    <div class="grid w-full max-w-md gap-4">
      <Terminal command="npm run build" duration={4200} output={"Reading 312 files\nWriting pages"} status="running" />
      <Terminal id="passed" command="npm run lint" duration={1900} output="No problems in 312 files" status="passed" />
      <Terminal command="npm run types" duration={72_000} output={"\x1b[31mrent.ts:4  Date expected, got a text\x1b[0m\n1 problem in 1 file"} status="failed" />
      <Terminal command="npm run images" duration={9100} output="38 of 120 pictures" status="stopped" />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <States />
    </div>
  );
}
