import { Icon } from "@rivetjs/kit/icon";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { Printer, Share } from "lucide";
import cactus from "../assets/cactus.jpg?image";
import cherries from "../assets/cherries.jpg?image";

export const head = { title: "HoldMenu: Disabled" };

// #region demo
export function Disabled() {
  return (
    <div class="flex gap-4">
      <HoldMenu>
        <HoldMenu.Trigger id="ready" class="size-32 overflow-hidden rounded-2xl">
          <img src={cactus.src} alt="Window sill" class="size-full object-cover" />
        </HoldMenu.Trigger>
        <HoldMenu.Menu>
          <HoldMenu.Item icon={<Icon icon={Share} />}>Share</HoldMenu.Item>
          <HoldMenu.Item icon={<Icon icon={Printer} />} isDisabled>
            Print
          </HoldMenu.Item>
        </HoldMenu.Menu>
      </HoldMenu>
      <HoldMenu isDisabled>
        <HoldMenu.Trigger id="uploading" class="size-32 overflow-hidden rounded-2xl">
          <img src={cherries.src} alt="Cherries, uploading" class="size-full object-cover opacity-50" />
        </HoldMenu.Trigger>
        <HoldMenu.Menu>
          <HoldMenu.Item icon={<Icon icon={Share} />}>Share</HoldMenu.Item>
        </HoldMenu.Menu>
      </HoldMenu>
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
