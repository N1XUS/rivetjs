import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SelectGrid } from "@rivetjs/ui/select-grid";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SelectGrid: Controlled" };

// #region demo
const PHOTOS = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dune", name: "Dunes", src: dune.src },
  { id: "bloom", name: "Peony", src: bloom.src },
  { id: "tide", name: "Evening tide", src: tide.src },
  { id: "cactus", name: "Window sill", src: cactus.src },
  { id: "oranges", name: "Blood oranges", src: oranges.src },
];

export function UpToThree() {
  const picked = signal(["pine", "dune"]);
  return (
    <div class="flex w-full max-w-xs flex-col gap-3">
      <div class="flex items-center justify-between">
        <span id="picked" class="text-sm text-muted">
          {picked().length} of 3
        </span>
        <Button size="sm" variant="secondary" onPress={() => picked.set([])}>
          Clear
        </Button>
      </div>
      <SelectGrid
        aria-label="Photos"
        defaultColumns={3}
        selectedKeys={picked()}
        onSelectionChange={(keys) => {
          if (keys.size <= 3) picked.set([...keys]);
        }}
      >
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
    <UpToThree />
  </main>
);
