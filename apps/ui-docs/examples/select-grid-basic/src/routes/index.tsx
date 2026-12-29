import { signal } from "@rivetjs/reactivity";
import { SelectGrid } from "@rivetjs/ui/select-grid";
import avocado from "../assets/avocado.jpg?image";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import cherries from "../assets/cherries.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import ember from "../assets/cover-ember.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SelectGrid: Usage" };

// #region demo
const PHOTOS = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dune", name: "Dunes", src: dune.src },
  { id: "bloom", name: "Peony", src: bloom.src },
  { id: "tide", name: "Evening tide", src: tide.src },
  { id: "cactus", name: "Window sill", src: cactus.src },
  { id: "oranges", name: "Blood oranges", src: oranges.src },
  { id: "ember", name: "Last light", src: ember.src },
  { id: "cherries", name: "Cherries", src: cherries.src },
  { id: "avocado", name: "Breakfast", src: avocado.src },
];

export function Basic() {
  const selected = signal<ReadonlySet<string>>(new Set());
  return (
    <div class="flex w-full max-w-xs flex-col gap-3">
      <SelectGrid aria-label="Photos" defaultColumns={3} selectedKeys={selected}>
        {PHOTOS.map((photo) => (
          <SelectGrid.Item id={photo.id}>
            <img src={photo.src} alt={photo.name} />
          </SelectGrid.Item>
        ))}
      </SelectGrid>
      <p id="select-count" class="text-center text-sm text-muted" role="status">
        {selected().size ? `${selected().size} selected` : "Nothing selected"}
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
