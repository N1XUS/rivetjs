import { Terminal } from "@rivetjs/ui/terminal";

export const head = { title: "Terminal: Long Output" };

// #region demo
const LINES = Array.from({ length: 3000 }, (_, i) => `ok  photo-${String(i + 1).padStart(4, "0")}.jpg`);

export function Photos() {
  return (
    <Terminal
      class="max-w-md"
      command="npm run photos"
      defaultExpanded
      duration={48_300}
      maxLines={200}
      output={LINES}
      status="passed"
      title="3,000 photos checked"
      visibleLines={8}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Photos />
    </div>
  );
}
