import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { ActionBar } from "@rivetjs/ui/action-bar";
import { Button } from "@rivetjs/ui/button";
import { SelectGrid } from "@rivetjs/ui/select-grid";
import { Toast, ToastQueue } from "@rivetjs/ui/toast";
import { Star, Trash2, X } from "lucide";
import avocado from "../assets/avocado.jpg?image";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import cherries from "../assets/cherries.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import ember from "../assets/cover-ember.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SelectGrid: Photo library" };

// #region demo
interface Photo {
  id: string;
  name: string;
  src: string;
  isFavourite: boolean;
}

const SHOTS = [
  { name: "Pine forest", src: pine.src },
  { name: "Dunes", src: dune.src },
  { name: "Peony", src: bloom.src },
  { name: "Evening tide", src: tide.src },
  { name: "Window sill", src: cactus.src },
  { name: "Blood oranges", src: oranges.src },
  { name: "Last light", src: ember.src },
  { name: "Cherries", src: cherries.src },
  { name: "Breakfast", src: avocado.src },
];
// Every row starts with another picture, whatever the number of columns.
const PHOTOS: Photo[] = Array.from({ length: 60 }, (_, i) => {
  const shot = SHOTS[(i * 4 + Math.floor(i / 9)) % SHOTS.length]!;
  return { id: `photo-${i + 1}`, name: `${shot.name}, ${i + 1}`, src: shot.src, isFavourite: i === 7 };
});

const queue = new ToastQueue({ name: "library", maxVisibleToasts: 1 });

export function Library() {
  const photos = signal(PHOTOS);
  const selected = signal<ReadonlySet<string>>(new Set());
  const clear = () => selected.set(new Set());

  const favourite = () => {
    photos.set(photos().map((photo) => (selected().has(photo.id) ? { ...photo, isFavourite: true } : photo)));
    clear();
  };
  const remove = () => {
    const before = photos();
    const count = selected().size;
    photos.set(before.filter((photo) => !selected().has(photo.id)));
    clear();
    const key = queue.add({
      title: count === 1 ? "1 photo deleted" : `${count} photos deleted`,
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
    <main class="mx-auto w-full max-w-md px-2 pt-4 pb-24">
      <Toast.Provider placement="top" queue={queue} />
      <header class="flex items-baseline justify-between px-2 pb-3">
        <h2 class="text-lg font-semibold">Library</h2>
        <span id="library-total" class="text-sm text-muted">
          {photos().length} photos
        </span>
      </header>
      <SelectGrid aria-label="Photos" selectedKeys={selected}>
        <For each={photos()} by={(photo) => photo.id}>
          {(photo) => (
            <SelectGrid.Item id={photo().id}>
              <img src={photo().src} alt={photo().name} />
              <Show when={photo().isFavourite}>
                <span role="img" aria-label="Favourite" class="absolute start-2 bottom-2 text-white drop-shadow-md">
                  <Icon icon={Star} size={14} class="fill-current" />
                </span>
              </Show>
            </SelectGrid.Item>
          )}
        </For>
      </SelectGrid>
      <ActionBar isOpen={selected().size > 0} aria-label="Selected photos">
        <ActionBar.Prefix>
          <span id="library-count" class="px-2 text-sm font-medium tabular-nums whitespace-nowrap">
            {selected().size} selected
          </span>
        </ActionBar.Prefix>
        <ActionBar.Content>
          <Button size="sm" variant="ghost" onPress={favourite}>
            <Icon icon={Star} />
            <span class="action-bar__label">Favourite</span>
          </Button>
          <Button size="sm" variant="ghost" class="text-danger" onPress={remove}>
            <Icon icon={Trash2} />
            <span class="action-bar__label">Delete</span>
          </Button>
        </ActionBar.Content>
        <ActionBar.Suffix>
          <Button size="sm" variant="ghost" isIconOnly aria-label="Clear selection" onPress={clear}>
            <Icon icon={X} />
          </Button>
        </ActionBar.Suffix>
      </ActionBar>
    </main>
  );
}
// #endregion

export default function Demo() {
  return <Library />;
}
