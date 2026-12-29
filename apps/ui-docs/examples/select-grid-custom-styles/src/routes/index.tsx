import { SelectGrid } from "@rivetjs/ui/select-grid";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SelectGrid: Tailwind CSS" };

// #region demo
const PHOTOS = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dune", name: "Dunes", src: dune.src },
  { id: "bloom", name: "Peony", src: bloom.src },
  { id: "tide", name: "Evening tide", src: tide.src },
  { id: "cactus", name: "Window sill", src: cactus.src },
  { id: "oranges", name: "Blood oranges", src: oranges.src },
];

export function People() {
  return (
    <SelectGrid class="w-full max-w-xs gap-4 [--select-grid-item-radius:999px]" aria-label="Photos" defaultColumns={3} defaultSelectedKeys={["pine"]}>
      {PHOTOS.map((photo) => (
        <SelectGrid.Item id={photo.id}>
          {() => (
            <>
              <SelectGrid.Media class="ring-violet-600 in-aria-pressed:ring-3">
                <img src={photo.src} alt={photo.name} />
              </SelectGrid.Media>
              <SelectGrid.Check class="end-0 bottom-0 size-6 bg-violet-600 text-white ring-2 ring-background" />
            </>
          )}
        </SelectGrid.Item>
      ))}
    </SelectGrid>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-dvh items-center justify-center p-6">
    <People />
  </main>
);
