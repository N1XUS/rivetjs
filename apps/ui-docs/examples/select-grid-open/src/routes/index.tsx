import { signal } from "@rivetjs/reactivity";
import { SelectGrid } from "@rivetjs/ui/select-grid";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SelectGrid: Open with a Tap" };

// #region demo
const PHOTOS = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dune", name: "Dunes", src: dune.src },
  { id: "bloom", name: "Peony", src: bloom.src },
  { id: "tide", name: "Evening tide", src: tide.src },
  { id: "cactus", name: "Window sill", src: cactus.src },
  { id: "oranges", name: "Blood oranges", src: oranges.src },
];

export function Album() {
  const open = signal(PHOTOS[0]!);
  return (
    <div class="flex w-full max-w-xs flex-col gap-1">
      <img id="large" src={open().src} alt={open().name} class="aspect-4/3 w-full rounded-lg object-cover" />
      <SelectGrid aria-label="Photos" defaultColumns={3} onAction={(id) => open.set(PHOTOS.find((photo) => photo.id === id)!)}>
        {PHOTOS.map((photo) => (
          <SelectGrid.Item id={photo.id}>
            <img src={photo.src} alt={photo.name} />
          </SelectGrid.Item>
        ))}
      </SelectGrid>
    </div>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-dvh items-center justify-center p-6">
    <Album />
  </main>
);
