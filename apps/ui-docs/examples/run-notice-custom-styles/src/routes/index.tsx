import { RunNotice } from "@rivetjs/ui/run-notice";

export const head = { title: "RunNotice: Custom Styles" };

// #region demo
export function Styled() {
  return (
    <RunNotice class="max-w-md rounded-xl bg-warning-soft px-4 pb-2" reason="offline">
      <RunNotice.Mark class="[--run-mark-size:16px]" />
      <RunNotice.Text class="font-normal" />
      <RunNotice.Action variant="primary" />
    </RunNotice>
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
