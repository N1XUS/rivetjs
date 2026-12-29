import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Show } from "@rivetjs/runtime/dom";
import { Chip } from "@rivetjs/ui/chip";
import { HoldFan } from "@rivetjs/ui/hold-fan";
import { Toast, ToastQueue } from "@rivetjs/ui/toast";
import { Bookmark, BookmarkMinus, MapPin, Phone, Route, Share } from "lucide";
import cactus from "../assets/cactus.jpg?image";
import oranges from "../assets/oranges.jpg?image";

export const head = { title: "HoldFan: Places nearby" };

// #region demo
const PLACES = [
  { id: "sill", name: "Sill & Stone", kind: "Plants, open until seven", way: "4 minutes on foot", image: cactus.src },
  { id: "orchard", name: "Orchard Corner", kind: "Juice bar, open until nine", way: "12 minutes on foot", image: oranges.src },
];

const queue = new ToastQueue({ name: "places", maxVisibleToasts: 1 });

export function Places() {
  const saved = signal<readonly string[]>([]);
  const toggle = (id: string) => saved.set(saved().includes(id) ? saved().filter((other) => other !== id) : [...saved(), id]);
  return (
    <div class="grid w-full max-w-sm gap-4">
      <Toast.Provider placement="bottom" queue={queue} />
      {PLACES.map((place) => (
        <HoldFan>
          <HoldFan.Trigger id={`place-${place.id}`} class="w-full overflow-hidden rounded-3xl bg-surface shadow-surface">
            <img src={place.image} alt="" class="h-36 w-full object-cover" />
            <span class="flex items-center justify-between gap-3 p-4">
              <span class="min-w-0">
                <span class="block truncate text-base font-medium">{place.name}</span>
                <span class="block truncate text-sm text-muted">{place.kind}</span>
              </span>
              <Show when={saved().includes(place.id)} fallback={<Icon icon={MapPin} size={20} class="shrink-0 text-muted" />}>
                <Chip color="success" variant="soft">
                  Saved
                </Chip>
              </Show>
            </span>
          </HoldFan.Trigger>
          <HoldFan.Menu aria-label={`Actions for ${place.name}`}>
            <HoldFan.Item icon={<Icon icon={saved().includes(place.id) ? BookmarkMinus : Bookmark} />} onAction={() => toggle(place.id)}>
              {saved().includes(place.id) ? "Remove" : "Save"}
            </HoldFan.Item>
            <HoldFan.Item icon={<Icon icon={Phone} />} onAction={() => queue.add({ title: `Calling ${place.name}` })}>
              Call
            </HoldFan.Item>
            <HoldFan.Item icon={<Icon icon={Route} />} onAction={() => queue.add({ title: place.way, description: place.name })}>
              Way there
            </HoldFan.Item>
            <HoldFan.Item icon={<Icon icon={Share} />} onAction={() => queue.add({ title: "Link copied", description: place.name })}>
              Share
            </HoldFan.Item>
          </HoldFan.Menu>
        </HoldFan>
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Places />
    </div>
  );
}
