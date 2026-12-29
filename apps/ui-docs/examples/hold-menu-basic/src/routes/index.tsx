import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { Copy, Share, Star, Trash2 } from "lucide";
import pine from "../assets/cover-pine.jpg?image";

export const head = { title: "HoldMenu: Usage" };

// #region demo
export function Basic() {
  const status = signal("Hold the photo.");
  return (
    <div class="flex flex-col items-center gap-4">
      <HoldMenu>
        <HoldMenu.Trigger id="hold-basic" class="size-36 overflow-hidden rounded-2xl">
          <img src={pine.src} alt="Pine forest in the fog" class="size-full object-cover" />
        </HoldMenu.Trigger>
        <HoldMenu.Menu>
          <HoldMenu.Item icon={<Icon icon={Copy} />} onAction={() => status.set("Copied")}>
            Copy
          </HoldMenu.Item>
          <HoldMenu.Item icon={<Icon icon={Share} />} onAction={() => status.set("Shared")}>
            Share
          </HoldMenu.Item>
          <HoldMenu.Item icon={<Icon icon={Star} />} onAction={() => status.set("Added to favourites")}>
            Favourite
          </HoldMenu.Item>
          <HoldMenu.Item icon={<Icon icon={Trash2} />} color="danger" onAction={() => status.set("Deleted")}>
            Delete
          </HoldMenu.Item>
        </HoldMenu.Menu>
      </HoldMenu>
      <p id="hold-basic-status" class="text-sm text-muted" role="status">
        {status}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Basic />
    </div>
  );
}
