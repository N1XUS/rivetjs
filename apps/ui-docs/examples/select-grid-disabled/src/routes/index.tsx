import { SelectGrid } from "@rivetjs/ui/select-grid";
import bloom from "../assets/cover-bloom.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import pine from "../assets/cover-pine.jpg?image";

export const head = { title: "SelectGrid: Disabled" };

// #region demo
const PHOTOS = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dune", name: "Dunes", src: dune.src },
  { id: "bloom", name: "Peony", src: bloom.src },
];

export function Disabled() {
  return (
    <div class="flex w-full max-w-xs flex-col gap-6">
      <SelectGrid aria-label="Photos" defaultColumns={3}>
        {PHOTOS.map((photo) => (
          <SelectGrid.Item id={photo.id} isDisabled={photo.id === "dune"}>
            <img src={photo.src} alt={photo.name} />
          </SelectGrid.Item>
        ))}
      </SelectGrid>
      <SelectGrid id="locked" aria-label="Photos of the order" defaultColumns={3} defaultSelectedKeys={["pine", "dune"]} isDisabled>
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
    <Disabled />
  </main>
);
