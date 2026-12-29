import { MorphButton, type MorphButtonStatus } from "@rivetjs/ui/morph-button";

export const head = { title: "MorphButton: States" };

const labels = { pending: "Sending", done: "Sent" };

// #region demo
const STATES: { status: MorphButtonStatus; progress?: number }[] = [
  { status: "idle" },
  { status: "pending" },
  { status: "pending", progress: 64 },
  { status: "failed" },
  { status: "done" },
];

export function States() {
  return (
    <dl class="grid w-full max-w-sm grid-cols-[auto_1fr] items-center gap-x-5 gap-y-6">
      {STATES.map(({ status, progress }) => (
        <>
          <dt class="text-sm text-muted">{progress === undefined ? status : `${status}, ${progress} %`}</dt>
          <dd class="m-0">
            <MorphButton
              id={progress === undefined ? status : "progress"}
              align="start"
              defaultStatus={status}
              progress={progress}
              labels={labels}
              error="No connection."
              errorSide="end"
            >
              Send
            </MorphButton>
          </dd>
        </>
      ))}
      <dt class="text-sm text-muted">disabled</dt>
      <dd class="m-0">
        <MorphButton id="disabled" isDisabled>
          Send
        </MorphButton>
      </dd>
    </dl>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <States />
  </main>
);
