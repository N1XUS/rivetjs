import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: States" };

// #region demo
export function States() {
  return (
    <div class="grid w-full max-w-3xl gap-8 sm:grid-cols-2">
      <BlindControl id="ok" label="Still" value={0.6} stops={[]} />
      <BlindControl id="asked" label="On its way" value={0.8} asked={0.2} stops={[]} />
      <BlindControl id="lost" label="No answer" value={0.4} isUnanswered onRetry={() => {}} stops={[]} />
      <BlindControl id="off" label="Too much wind" value={1} isDisabled stops={[]} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <States />
    </div>
  );
}
