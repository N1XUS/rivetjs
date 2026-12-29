import { Icon } from "@rivetjs/kit/icon";
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Download, Heart, Share } from "lucide";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "HoldFan: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  const item = "rounded-xl border border-border shadow-none";
  return (
    <HoldFan>
      <HoldFan.Trigger id="photo" class="size-56 overflow-hidden rounded-md">
        <img src={tide.src} alt="Evening tide" class="size-full object-cover" />
      </HoldFan.Trigger>
      <HoldFan.Menu backdropClass="bg-transparent backdrop-saturate-50">
        <HoldFan.Item class={item} icon={<Icon icon={Heart} />}>
          Like
        </HoldFan.Item>
        <HoldFan.Item class={item} icon={<Icon icon={Share} />}>
          Share
        </HoldFan.Item>
        <HoldFan.Item class={item} icon={<Icon icon={Download} />}>
          Keep
        </HoldFan.Item>
      </HoldFan.Menu>
    </HoldFan>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomStyles />
    </div>
  );
}
