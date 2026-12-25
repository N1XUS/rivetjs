import { createDevice } from "@rivetjs/cdk/device";
import { BlindControl } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: A motor" };

// #region demo
const after = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Bedroom() {
  const blind = createDevice<number>({
    value: 0.8,
    /** A motor that says where it is. A newer wish stops it on its way. */
    async send(goal): Promise<number | void> {
      await after(200);
      while (Math.abs(goal - blind.value()) > 0.01) {
        const now = blind.value();
        const next = now + Math.max(-0.062, Math.min(0.062, goal - now));
        if (blind.asked() !== goal) return now;
        blind.report(next);
        await after(100);
      }
    },
  });
  return (
    <BlindControl
      id="blind"
      class="max-w-sm"
      label="Bedroom blind"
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
      <Bedroom />
    </div>
  );
}
