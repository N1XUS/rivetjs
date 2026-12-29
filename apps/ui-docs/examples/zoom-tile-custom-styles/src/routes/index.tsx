import { ZoomTile } from "@rivetjs/ui/zoom-tile";

export const head = { title: "ZoomTile: Custom Styles" };

// #region demo
/** While it is big the ticket is not in its place any more: what it had from there is given to the layer too. */
const PAPER = "font-mono [&_dt]:text-amber-700";

export function Seat() {
  return (
    <div class={["w-full max-w-xs", PAPER]}>
      <ZoomTile id="seat" label="Zoom the ticket" class="[--zoom-tile-radius:6px]" layerClass={`${PAPER} [--zoom-tile-backdrop:var(--color-amber-100)]`}>
        <dl class="grid grid-cols-2 gap-4 bg-amber-50 p-5 text-sm text-amber-950">
          <div>
            <dt>Train</dt>
            <dd class="text-lg font-semibold">IC 804</dd>
          </div>
          <div>
            <dt>Seat</dt>
            <dd class="text-lg font-semibold">41 A</dd>
          </div>
          <div class="col-span-2">
            <dt>Quiet car, platform</dt>
            <dd class="text-lg font-semibold">7, sector B</dd>
          </div>
        </dl>
      </ZoomTile>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Seat />
    </div>
  );
}
