import { Button } from "@rivetjs/ui/button";
import { SelectGrid, useSelectGrid } from "@rivetjs/ui/select-grid";
import bloom from "../assets/cover-bloom.jpg?image";
import cactus from "../assets/cactus.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "SelectGrid: Headings" };

// #region demo
const PHOTOS = [
  { id: "pine", name: "Pine forest", src: pine.src },
  { id: "dune", name: "Dunes", src: dune.src },
  { id: "bloom", name: "Peony", src: bloom.src },
  { id: "tide", name: "Evening tide", src: tide.src },
  { id: "cactus", name: "Window sill", src: cactus.src },
  { id: "oranges", name: "Blood oranges", src: oranges.src },
];
const MONTHS = [
  { name: "December", photos: PHOTOS.slice(0, 4) },
  { name: "November", photos: PHOTOS.slice(4) },
];

function SelectMonth({ ids }: { ids: string[] }) {
  const grid = useSelectGrid();
  const isWhole = () => ids.every(grid.isSelected);
  const toggle = () => {
    const isTaking = !isWhole();
    ids.filter((id) => grid.isSelected(id) !== isTaking).forEach(grid.toggle);
  };
  return (
    <Button class="-me-3" size="sm" variant="ghost" onPress={toggle}>
      {isWhole() ? "Deselect" : "Select"}
    </Button>
  );
}

export function Months() {
  return (
    <SelectGrid class="w-full max-w-xs" aria-label="Photos" defaultColumns={3}>
      {MONTHS.map((month) => (
        <>
          <SelectGrid.Heading class="flex items-center justify-between">
            {month.name}
            <SelectMonth ids={month.photos.map((photo) => photo.id)} />
          </SelectGrid.Heading>
          {month.photos.map((photo) => (
            <SelectGrid.Item id={photo.id}>
              <img src={photo.src} alt={photo.name} />
            </SelectGrid.Item>
          ))}
        </>
      ))}
    </SelectGrid>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-dvh items-center justify-center p-6">
    <Months />
  </main>
);
