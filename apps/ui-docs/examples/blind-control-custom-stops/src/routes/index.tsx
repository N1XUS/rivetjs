import { createDevice } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { BlindControl } from "@rivetjs/ui/blind-control";
import { ChevronDown, ChevronUp, Square } from "lucide";

export const head = { title: "BlindControl: Custom stops" };

// #region demo
const after = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function Kitchen() {
  const blind = createDevice<number>({
    value: 0.9,
    /** The motor says where it is, until it is there or asked for something else. */
    async send(goal): Promise<number | void> {
      while (Math.abs(goal - blind.value()) > 0.01) {
        const now = blind.value();
        if (blind.asked() !== goal) return now;
        blind.report(now + Math.max(-0.05, Math.min(0.05, goal - now)));
        await after(100);
      }
    },
  });
  return (
    <BlindControl id="blind" class="max-w-sm" label="Kitchen blind" value={blind.value} asked={blind.asked} onChange={(value) => void blind.ask(value)}>
      <BlindControl.Scene />
      <BlindControl.Status />
      <BlindControl.Stops>
        <BlindControl.Stop aria-label="Up" value={1}>
          <Icon icon={ChevronUp} />
        </BlindControl.Stop>
        <Button
          id="halt"
          isIconOnly
          aria-label="Stop"
          class="h-11 w-14 [--button-bg:var(--surface)]"
          variant="tertiary"
          onPress={() => void blind.ask(blind.value())}
        >
          <Icon icon={Square} />
        </Button>
        <BlindControl.Stop id="down" aria-label="Down" value={0}>
          <Icon icon={ChevronDown} />
        </BlindControl.Stop>
      </BlindControl.Stops>
    </BlindControl>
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
