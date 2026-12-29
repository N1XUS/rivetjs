import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import { Card } from "@rivetjs/ui/card";
import { Button } from "@rivetjs/ui/button";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { PriceTicker, type PriceTickerItem } from "@rivetjs/ui/price-ticker";
import { Leaf, Star, Trees, Zap } from "lucide";

export const head = { title: "PriceTicker: Custom row" };

// #region demo
const logos: Record<string, IconNode> = { fern: Leaf, kilo: Zap, moss: Trees };
const LIST: PriceTickerItem[] = [
  { id: "fern", name: "Fern & Co", description: "Milan", price: 48.12, open: 47.27, history: [47.3, 47.1, 47.6, 47.9, 47.8] },
  { id: "kilo", name: "Kilo Grid", description: "Milan", price: 212.85, open: 212.2, history: [212.2, 213.4, 213.1, 212.5] },
  { id: "moss", name: "Alder Moss", description: "Oslo", price: 16.03, open: 16.37, history: [16.4, 16.3, 16.35, 16.1] },
];

export function CustomRow() {
  const items = signal<PriceTickerItem[]>(LIST);
  const stars = signal<readonly string[]>(["fern"]);
  const turn = (id: string) => stars.set(stars().includes(id) ? stars().filter((one) => one !== id) : [...stars(), id]);
  const next = () => items.set(items().map((item) => (item.id === "moss" ? { ...item, price: item.price === 16.03 ? 17.2 : 16.03 } : item)));
  return (
    <Card class="w-full max-w-sm gap-4 p-5 [--price-ticker-columns:auto_minmax(0,1fr)_auto_auto]">
      <PriceTicker currency="EUR" items={items()} label="Watchlist" sort="move">
        <PriceTicker.Head />
        <PriceTicker.List>
          {(item) => (
            <PriceTicker.Row item={item()}>
              {({ id }) => (
                <>
                  <span class="grid size-11 place-items-center rounded-xl bg-default">
                    <Icon class="size-5" icon={logos[id]!} />
                  </span>
                  <PriceTicker.RowWords />
                  <PriceTicker.RowNumbers />
                  <ToggleButton
                    isIconOnly
                    class="group size-11 rounded-full md:size-11 [--toggle-button-bg-selected-hover:var(--default)] [--toggle-button-bg-selected:transparent]"
                    aria-label={`Follow ${item().name}`}
                    isSelected={stars().includes(id)}
                    onChange={() => turn(id)}
                    variant="ghost"
                  >
                    <span class="grid *:size-5 *:[grid-area:1/1]">
                      <Icon class="text-muted" icon={Star} />
                      {/* The full star grows out of the middle of the empty one, a little too far, and shrinks back into it. */}
                      <Icon
                        class="scale-40 fill-current text-warning opacity-0 transition-[scale,opacity] duration-150 group-data-[selected=true]:scale-100 group-data-[selected=true]:opacity-100 group-data-[selected=true]:duration-400 group-data-[selected=true]:ease-[cubic-bezier(0.34,2.2,0.5,1)] motion-reduce:transition-none"
                        icon={Star}
                      />
                    </span>
                  </ToggleButton>
                </>
              )}
            </PriceTicker.Row>
          )}
        </PriceTicker.List>
      </PriceTicker>
      <Button id="next" size="sm" variant="secondary" onPress={next}>
        New price for Moss
      </Button>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomRow />
    </div>
  );
}
