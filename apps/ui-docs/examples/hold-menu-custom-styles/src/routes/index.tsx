import { Icon } from "@rivetjs/kit/icon";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { Share, Trash2 } from "lucide";
import pine from "../assets/cover-pine.jpg?image";

export const head = { title: "HoldMenu: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <HoldMenu>
      <HoldMenu.Trigger id="photo" class="size-40 overflow-hidden rounded-md border-2 border-foreground">
        <img src={pine.src} alt="Pine forest" class="size-full object-cover" />
      </HoldMenu.Trigger>
      <HoldMenu.Menu class="w-44 border border-border shadow-none [--hold-menu-radius:0.5rem]" backdropClass="bg-backdrop backdrop-blur-none">
        <HoldMenu.Item class="rounded-sm" icon={<Icon icon={Share} />}>
          Share
        </HoldMenu.Item>
        <HoldMenu.Item class="rounded-sm" color="danger" icon={<Icon icon={Trash2} />}>
          Delete
        </HoldMenu.Item>
      </HoldMenu.Menu>
    </HoldMenu>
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
