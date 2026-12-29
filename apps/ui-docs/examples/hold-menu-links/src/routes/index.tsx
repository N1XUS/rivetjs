import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { MapPin, Star } from "lucide";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "HoldMenu: Links" };

// #region demo
export function Links() {
  return (
    <div class="grid justify-items-center gap-3">
      <HoldMenu>
        <HoldMenu.Trigger
          class="size-40 overflow-hidden rounded-3xl"
          render={({ children, ...props }) => (
            <a {...(props as JSX.IntrinsicElements["a"])} id="album" href="#album">
              {children as Content}
            </a>
          )}
        >
          <img src={tide.src} alt="Evening tide, 48 photos" class="size-full object-cover" />
        </HoldMenu.Trigger>
        <HoldMenu.Menu>
          <HoldMenu.Item href="#map" icon={<Icon icon={MapPin} />}>
            Open the map
          </HoldMenu.Item>
          <HoldMenu.Item icon={<Icon icon={Star} />}>Favourite</HoldMenu.Item>
        </HoldMenu.Menu>
      </HoldMenu>
      <p id="map" class="rounded-full px-3 py-1 text-sm text-muted target:bg-default">
        Taken at the north beach
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Links />
    </div>
  );
}
