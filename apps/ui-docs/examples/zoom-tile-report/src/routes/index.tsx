import { For } from "@rivetjs/runtime/dom";
import { Card } from "@rivetjs/ui/card";
import { ZoomTile } from "@rivetjs/ui/zoom-tile";

export const head = { title: "ZoomTile: More when it is near" };

// #region demo
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Thousands of readers. */
const READERS = [12, 18, 15, 24, 31, 27, 38, 34, 46, 52, 49, 61];
const POINTS = READERS.map((value, i) => ({ month: MONTHS[i]!, value, x: 14 + i * 24.7, y: 112 - value * 1.45 }));
const LINE = `M${POINTS.map(({ x, y }) => `${x} ${y}`).join("L")}`;

const Readers = (props: { isNear: () => boolean }) => (
  <svg viewBox="0 0 300 128" class="block w-full" role="img" aria-label="Readers a month: from 12 thousand in January to 61 thousand in December">
    <path d={`${LINE}L${POINTS.at(-1)!.x} 128L${POINTS[0]!.x} 128Z`} class="fill-accent opacity-15" />
    <path d={LINE} class="fill-none stroke-accent" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
    <g class={["text-[6px] transition-opacity", props.isNear() ? "" : "opacity-0"]} text-anchor="middle">
      <For each={POINTS} by={(point) => point.month}>
        {(point) => (
          <>
            <circle cx={point().x} cy={point().y} r="2" class="fill-accent" />
            <text x={point().x} y={point().y - 6} class="fill-foreground font-semibold" data-value={point().month}>
              {point().value}
            </text>
            <text x={point().x} y="124" class="fill-muted">
              {point().month}
            </text>
          </>
        )}
      </For>
    </g>
  </svg>
);

export function Report() {
  return (
    <Card class="w-full max-w-md gap-4">
      <Card.Header>
        <Card.Title>Readers</Card.Title>
        <Card.Description>61 thousand in December. Pinch the chart, or press it twice.</Card.Description>
      </Card.Header>
      <Card.Content>
        <ZoomTile id="readers" label="Zoom the chart">
          {(isNear) => (
            <div class="bg-surface">
              <Readers isNear={isNear} />
            </div>
          )}
        </ZoomTile>
      </Card.Content>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="grid min-h-dvh place-items-center p-4">
      <Report />
    </div>
  );
}
