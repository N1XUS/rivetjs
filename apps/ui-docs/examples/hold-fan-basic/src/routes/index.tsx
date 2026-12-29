import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Bookmark, Heart, Reply, Share } from "lucide";
import dune from "../assets/cover-dune.jpg?image";

export const head = { title: "HoldFan: Usage" };

// #region demo
export function Basic() {
  const status = signal("Hold anywhere on the photo.");
  return (
    <div class="flex w-full max-w-72 flex-col items-center gap-4">
      <HoldFan>
        <HoldFan.Trigger id="fan-basic" class="aspect-square w-full overflow-hidden rounded-3xl">
          <img src={dune.src} alt="Dunes in the afternoon" class="size-full object-cover" />
        </HoldFan.Trigger>
        <HoldFan.Menu>
          <HoldFan.Item icon={<Icon icon={Bookmark} />} onAction={() => status.set("Saved")}>
            Save
          </HoldFan.Item>
          <HoldFan.Item icon={<Icon icon={Heart} />} onAction={() => status.set("Liked")}>
            Like
          </HoldFan.Item>
          <HoldFan.Item icon={<Icon icon={Share} />} onAction={() => status.set("Shared")}>
            Share
          </HoldFan.Item>
          <HoldFan.Item icon={<Icon icon={Reply} />} onAction={() => status.set("Answered")}>
            Reply
          </HoldFan.Item>
        </HoldFan.Menu>
      </HoldFan>
      <p id="fan-basic-status" class="text-sm text-muted" role="status">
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
