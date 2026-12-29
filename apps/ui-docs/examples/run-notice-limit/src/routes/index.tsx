import { signal } from "@rivetjs/reactivity";
import { RunNotice } from "@rivetjs/ui/run-notice";

export const head = { title: "RunNotice: Limit" };

// #region demo
const UNTIL = new Date("2027-03-15T14:05:00Z");

export function Limit() {
  const model = signal("Thorough");
  return (
    <div class="w-full max-w-md text-[15px] leading-6">
      <p class="m-0">Harbour Street is the better one: it has a lift, and</p>
      <RunNotice
        actionLabel="Use Quick"
        reason={model() === "Thorough" ? "limit" : undefined}
        timeZone="UTC"
        until={UNTIL}
        onAction={() => model.set("Quick")}
      />
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Limit />
    </div>
  );
}
