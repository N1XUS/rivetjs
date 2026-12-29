import { signal } from "@rivetjs/reactivity";
import { BarList } from "@rivetjs/ui/bar-list";
import { Segment } from "@rivetjs/ui/segment";
import { Switch } from "@rivetjs/ui/switch";

export const head = { title: "BarList: Order" };

// #region demo
const SOURCES = [
  { label: "Newsletter", value: 5230 },
  { label: "Search", value: 18420 },
  { label: "Podcasts", value: 640 },
  { label: "Direct", value: 12110 },
];
type Order = "descending" | "ascending" | "none";

export function Sorted() {
  const sort = signal<Order>("descending");
  const isAnimated = signal(true);
  return (
    <div class="grid w-full max-w-md gap-4">
      <Segment aria-label="Order" size="sm" selectedKey={sort()} onSelectionChange={(key) => sort.set(key as Order)}>
        <Segment.Item id="descending">Largest</Segment.Item>
        <Segment.Item id="ascending">Smallest</Segment.Item>
        <Segment.Item id="none">As written</Segment.Item>
      </Segment>
      <BarList aria-label="Visitors by source" items={SOURCES} sort={sort()} max={20000} isAnimated={isAnimated()} />
      <Switch isSelected={isAnimated}>
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          Rows move
        </Switch.Content>
      </Switch>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Sorted />
    </div>
  );
}
