import { MicSelector } from "@rivetjs/ui/mic-selector";

export const head = { title: "MicSelector: Permission States" };

// #region demo
function States() {
  return (
    <div class="flex w-full max-w-sm flex-col gap-6">
      {(["prompt", "requesting", "denied", "empty", "unavailable", "unsupported"] as const).map((status) => (
        <MicSelector id={status} variant="select" status={status}>
          <MicSelector.Status />
        </MicSelector>
      ))}
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <States />
    </div>
  );
}
