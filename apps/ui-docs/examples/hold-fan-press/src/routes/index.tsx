import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Download, Heart, Share } from "lucide";
import cherries from "../assets/cherries.jpg?image";

export const head = { title: "HoldFan: A Press Opens, a Hold Offers" };

// #region demo
export function Press() {
  const isTurned = signal(false);
  return (
    <HoldFan>
      <HoldFan.Trigger id="card" class="size-56 overflow-hidden rounded-3xl bg-surface shadow-surface" onClick={() => isTurned.set(!isTurned())}>
        <Show when={isTurned()} fallback={<img src={cherries.src} alt="Cherries" class="size-full object-cover" />}>
          <span class="grid size-full place-content-center gap-1 text-center">
            <span class="font-medium">Prunus avium</span>
            <span class="text-sm text-muted">June to August</span>
          </span>
        </Show>
      </HoldFan.Trigger>
      <HoldFan.Menu>
        <HoldFan.Item icon={<Icon icon={Heart} />}>Like</HoldFan.Item>
        <HoldFan.Item icon={<Icon icon={Share} />}>Share</HoldFan.Item>
        <HoldFan.Item icon={<Icon icon={Download} />}>Keep</HoldFan.Item>
      </HoldFan.Menu>
    </HoldFan>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Press />
    </div>
  );
}
