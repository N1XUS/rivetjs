import { BarList } from "@rivetjs/ui/bar-list";
import { Card } from "@rivetjs/ui/card";

export const head = { title: "BarList: Usage" };

// #region demo
const SOURCES = [
  { label: "Newsletter", value: 5230 },
  { label: "Search", value: 18420 },
  { label: "Direct", value: 12110 },
  { label: "Partner sites", value: 1890 },
  { label: "Podcasts", value: 640 },
];

function Sources() {
  return (
    <Card class="grid w-full max-w-md gap-4">
      <h2 class="text-base font-semibold">Where visitors come from</h2>
      <BarList aria-label="Visitors by source" items={SOURCES} format={{ notation: "compact" }} />
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Sources />
    </div>
  );
}
