import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { LayeredCard } from "@rivetjs/ui/layered-card";
import type { LayeredCardPosition } from "@rivetjs/ui/layered-card";
import { Segment } from "@rivetjs/ui/segment";
import runner from "../assets/shop-runner.jpg?image";

export const head = { title: "LayeredCard: Move it from your code" };

// #region demo
const FACTS = [
  ["Upper", "Knitted in one piece, 62% recycled yarn"],
  ["Sole", "Foam, 8 mm lower at the front"],
  ["Weight", "214 g in size 42"],
  ["Care", "Cold wash without the laces, dry in the shade"],
  ["Returns", "60 days, also when worn outside"],
];

export function Product() {
  const position = signal<LayeredCardPosition>("rest");
  const isFront = () => position() === "back";
  return (
    <LayeredCard position={position} away="fold" isSettling peek="52cqh" class="mx-auto h-dvh w-full max-w-md">
      <LayeredCard.Back class="bg-[#aaa49e]">
        <img src={runner.src} alt="Green running shoe from the side" class="product-picture absolute inset-0 m-auto w-full" />
        <Button id="look" size="sm" variant="secondary" class="absolute end-4 top-4" onPress={() => position.set(isFront() ? "rest" : "back")}>
          {isFront() ? "Show details" : "Look closer"}
        </Button>
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Fern runner, €129</LayeredCard.Title>
        <div class="flex flex-col gap-6 px-6 pb-6">
          <div id="sizes" class="flex flex-col gap-2">
            <span class="text-sm text-muted">Size</span>
            <Segment aria-label="Size" defaultSelectedKey="42" class="w-full">
              <Segment.Item id="41" class="flex-1">
                41
              </Segment.Item>
              <Segment.Item id="42" class="flex-1">
                42
              </Segment.Item>
              <Segment.Item id="43" class="flex-1">
                43
              </Segment.Item>
              <Segment.Item id="44" class="flex-1">
                44
              </Segment.Item>
            </Segment>
          </div>
          <Button fullWidth size="lg">
            Add to bag
          </Button>
          <dl class="text-sm">
            {FACTS.map(([name, text]) => (
              <div class="border-t border-separator py-4">
                <dt class="font-medium">{name}</dt>
                <dd class="text-muted">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
// #endregion

export default function Demo() {
  return <Product />;
}
