import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { SelectGrid } from "@rivetjs/ui/select-grid";
import { Minus, Plus } from "lucide";
import beanie from "../assets/shop-beanie.jpg?image";
import lamp from "../assets/shop-lamp.jpg?image";
import mug from "../assets/shop-mug.jpg?image";
import runner from "../assets/shop-runner.jpg?image";
import shirt from "../assets/shop-shirt.jpg?image";
import tote from "../assets/shop-tote.jpg?image";

export const head = { title: "SelectGrid: Number of columns" };

// #region demo
const SHOTS = [
  { name: "Mug", src: mug.src },
  { name: "Lamp", src: lamp.src },
  { name: "Tote bag", src: tote.src },
  { name: "Beanie", src: beanie.src },
  { name: "Runner", src: runner.src },
  { name: "Shirt", src: shirt.src },
];
const PRODUCTS = Array.from({ length: 35 }, (_, i) => {
  const shot = SHOTS[(i * 5 + Math.floor(i / 6)) % SHOTS.length]!;
  return { id: String(i + 1), name: `${shot.name}, ${i + 1}`, src: shot.src };
});

export function Columns() {
  const columns = signal(5);
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <p id="columns-now" class="text-sm text-muted" role="status">
          {columns()} in a row
        </p>
        <div class="flex gap-2">
          <Button isIconOnly variant="secondary" aria-label="Smaller pictures" isDisabled={columns() === 7} onPress={() => columns.set(columns() + 1)}>
            <Icon icon={Minus} />
          </Button>
          <Button isIconOnly variant="secondary" aria-label="Larger pictures" isDisabled={columns() === 2} onPress={() => columns.set(columns() - 1)}>
            <Icon icon={Plus} />
          </Button>
        </div>
      </div>
      <SelectGrid
        aria-label="Products"
        class="h-96 content-start overflow-y-auto overscroll-contain p-1"
        columns={columns()}
        onColumnsChange={(next) => columns.set(next)}
        minColumns={2}
        maxColumns={7}
      >
        {PRODUCTS.map((product) => (
          <SelectGrid.Item id={product.id}>
            <img src={product.src} alt={product.name} />
          </SelectGrid.Item>
        ))}
      </SelectGrid>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Columns />
    </div>
  );
}
