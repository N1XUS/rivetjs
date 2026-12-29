import type { SceneStepState } from "@rivetjs/cdk/device";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { DoorOpen } from "lucide";

export const head = { title: "SceneButton: Your own state" };

// #region demo
const all = (state: SceneStepState) => Array.from({ length: 5 }, () => state);

export function LeaveHome() {
  const steps = signal(all("rest"));
  const isOn = () => steps()[0] !== "rest";
  const toggle = () => {
    if (isOn()) return steps.set(all("rest"));
    steps.set(all("asked"));
    // One message from your hub per device.
    steps().forEach((_, index) => setTimeout(() => steps.set(steps().map((state, i) => (i === index && isOn() ? "done" : state))), 300 + index * 220));
  };
  return (
    <SceneButton id="leave" class="max-w-40" icon={<Icon icon={DoorOpen} />} isOn={isOn} steps={steps} onPress={toggle}>
      Leave home
    </SceneButton>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <LeaveHome />
    </div>
  );
}
