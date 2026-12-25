import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { HoldMenu } from "@rivetjs/ui/hold-menu";
import { Toast, ToastQueue } from "@rivetjs/ui/toast";
import { Share, Star, StarOff, Trash2 } from "lucide";
import avocado from "../assets/avocado.jpg?image";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import cherries from "../assets/cherries.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import ember from "../assets/cover-ember.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "HoldMenu: Photo album" };

// #region demo
interface Photo {
  id: string;
  name: string;
  src: string;
  isFavourite: boolean;
}

const PHOTOS: Photo[] = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dunes", name: "Dunes", src: dune.src },
  { id: "peony", name: "Peony", src: bloom.src },
  { id: "tide", name: "Evening tide", src: tide.src },
  { id: "cactus", name: "Window sill", src: cactus.src },
  { id: "oranges", name: "Blood oranges", src: oranges.src },
  { id: "sunset", name: "Last light", src: ember.src },
  { id: "cherries", name: "Cherries", src: cherries.src },
  { id: "avocado", name: "Breakfast", src: avocado.src },
].map((photo) => ({ ...photo, isFavourite: photo.id === "peony" }));

const queue = new ToastQueue({ name: "album", maxVisibleToasts: 1 });

export function Album() {
  const photos = signal(PHOTOS);

  const toggleFavourite = (id: string) => photos.set(photos().map((photo) => (photo.id === id ? { ...photo, isFavourite: !photo.isFavourite } : photo)));
  const remove = (gone: Photo) => {
    const before = photos();
    photos.set(before.filter((photo) => photo.id !== gone.id));
    const key = queue.add({
      title: "Deleted",
      description: gone.name,
      actionProps: {
        children: "Undo",
        onPress: () => {
          photos.set(before);
          queue.close(key);
        },
      },
    });
  };

  return (
    <section class="w-full max-w-sm">
      <Toast.Provider placement="bottom" queue={queue} />
      <header class="flex items-baseline justify-between pb-3">
        <h2 class="text-lg font-semibold">Spring</h2>
        <span id="album-count" class="text-sm text-muted">
          {photos().length} photos
        </span>
      </header>
      <ul class="grid grid-cols-3 gap-2">
        <For each={photos()} by={(photo) => photo.id}>
          {(photo) => (
            <li>
              <HoldMenu>
                <HoldMenu.Trigger id={`photo-${photo().id}`} class="aspect-square w-full overflow-hidden rounded-2xl">
                  <img src={photo().src} alt={photo().name} class="size-full object-cover" />
                  <Show when={photo().isFavourite}>
                    <span data-favourite="" role="img" aria-label="Favourite" class="absolute end-2 bottom-2 text-white drop-shadow-md">
                      <Icon icon={Star} size={16} class="fill-current" />
                    </span>
                  </Show>
                </HoldMenu.Trigger>
                <HoldMenu.Menu>
                  <HoldMenu.Item icon={<Icon icon={photo().isFavourite ? StarOff : Star} />} onAction={() => toggleFavourite(photo().id)}>
                    {photo().isFavourite ? "Remove favourite" : "Favourite"}
                  </HoldMenu.Item>
                  <HoldMenu.Item icon={<Icon icon={Share} />} onAction={() => queue.add({ title: "Link copied", description: photo().name })}>
                    Share
                  </HoldMenu.Item>
                  <HoldMenu.Item icon={<Icon icon={Trash2} />} color="danger" isDismissing onAction={() => remove(photo())}>
                    Delete
                  </HoldMenu.Item>
                </HoldMenu.Menu>
              </HoldMenu>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-4 pt-6">
      <Album />
    </div>
  );
}
