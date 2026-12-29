import { Icon } from "@rivetjs/kit/icon";
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Download, Heart, Share } from "lucide";
import bloom from "../assets/cover-bloom.jpg?image";
import ember from "../assets/cover-ember.jpg?image";

export const head = { title: "HoldFan: Disabled" };

// #region demo
export function Disabled() {
  return (
    <div class="flex gap-4">
      <HoldFan>
        <HoldFan.Trigger id="ready" class="size-36 overflow-hidden rounded-3xl">
          <img src={bloom.src} alt="Peony" class="size-full object-cover" />
        </HoldFan.Trigger>
        <HoldFan.Menu>
          <HoldFan.Item icon={<Icon icon={Heart} />}>Like</HoldFan.Item>
          <HoldFan.Item icon={<Icon icon={Share} />} isDisabled>
            Share
          </HoldFan.Item>
          <HoldFan.Item icon={<Icon icon={Download} />}>Keep</HoldFan.Item>
        </HoldFan.Menu>
      </HoldFan>
      <HoldFan isDisabled>
        <HoldFan.Trigger id="locked" class="size-36 overflow-hidden rounded-3xl">
          <img src={ember.src} alt="Last light, not shared yet" class="size-full object-cover opacity-50" />
        </HoldFan.Trigger>
        <HoldFan.Menu>
          <HoldFan.Item icon={<Icon icon={Heart} />}>Like</HoldFan.Item>
        </HoldFan.Menu>
      </HoldFan>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Disabled />
    </div>
  );
}
