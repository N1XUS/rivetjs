import { SelectGrid } from "@rivetjs/ui/select-grid";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SelectGrid: Custom Item" };

// #region demo
const PHOTOS = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dune", name: "Dunes", src: dune.src },
  { id: "bloom", name: "Peony", src: bloom.src },
  { id: "tide", name: "Evening tide", src: tide.src },
  { id: "cactus", name: "Window sill", src: cactus.src },
  { id: "oranges", name: "Blood oranges", src: oranges.src },
];

export function Story() {
  return (
    <SelectGrid class="w-full max-w-xs" aria-label="Photos of your story, in order" defaultColumns={3} defaultSelectedKeys={["pine"]}>
      {PHOTOS.map((photo) => (
        <SelectGrid.Item id={photo.id}>
          {(item) => (
            <>
              <SelectGrid.Media>
                <img src={photo.src} alt={photo.name} />
              </SelectGrid.Media>
              <span class="absolute end-1 bottom-1 size-5 rounded-full border-2 border-white shadow-sm" />
              <SelectGrid.Check>{item.isSelected() ? item.position() + 1 : ""}</SelectGrid.Check>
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
    <Story />
  </main>
);
