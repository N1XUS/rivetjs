import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { Plus } from "lucide";
import oranges from "../assets/oranges.jpg?image";

export const head = { title: "HoldMenu: Custom Action" };

// #region demo
const ALBUMS = [
  { name: "Spring", count: 48 },
  { name: "Trip", count: 312 },
  { name: "Kitchen", count: 9 },
];

export function CustomItem() {
  const album = signal("no album");
  return (
    <div class="grid justify-items-center gap-3">
      <HoldMenu>
        <HoldMenu.Trigger id="photo" class="size-40 overflow-hidden rounded-3xl">
          <img src={oranges.src} alt="Blood oranges" class="size-full object-cover" />
        </HoldMenu.Trigger>
        <HoldMenu.Menu aria-label="Add to">
          {ALBUMS.map(({ name, count }) => (
            <HoldMenu.Item textValue={name} icon={<Icon icon={Plus} />} onAction={() => album.set(name)}>
              <span class="block font-medium">{name}</span>
              <span class="block text-xs text-muted">{count} photos</span>
            </HoldMenu.Item>
          ))}
        </HoldMenu.Menu>
      </HoldMenu>
      <p role="status" class="text-sm text-muted">
        In {album()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <CustomItem />
    </div>
  );
}
