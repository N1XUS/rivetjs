import { createDevice } from "@rivetjs/cdk/device";
import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: No answer" };

// #region demo
export function Kitchen() {
  let tries = 0;
  const blind = createDevice({
    value: 0.5,
    async send() {
      await new Promise((resolve) => setTimeout(resolve, 700));
      if (++tries === 1) throw new Error("Out of reach");
    },
  });
  return (
    <BlindControl
      id="blind"
      class="max-w-sm"
      label="Kitchen blind"
      stops={[
        { name: "Up", value: 1 },
        { name: "Shade", value: 0.3 },
        { name: "Down", value: 0 },
      ]}
      value={blind.value}
      asked={blind.asked}
      isUnanswered={blind.isUnanswered}
      onChange={(value) => void blind.ask(value)}
      onRetry={() => void blind.retry()}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Kitchen />
    </div>
  );
}
