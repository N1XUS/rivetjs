import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { ZoomTile } from "@rivetjs/ui/zoom-tile";

import pines from "../../../_assets/cover-pine.jpg";

export const head = { title: "ZoomTile: Controlled" };

// #region demo
export function Pines() {
  const isOpen = signal(false);
  const count = signal(0);
  return (
    <div class="w-full max-w-sm">
      <ZoomTile
        label="Zoom the picture"
        class="aspect-4/3"
        maxScale={6}
        isOpen={isOpen}
        onOpenChange={(next) => {
          if (!next) count.set(count() + 1);
        }}
      >
        <img src={pines} alt="Pine trees in the mist" class="size-full object-cover" />
      </ZoomTile>
      <div class="flex items-center justify-between pt-3">
        <Button id="pines-open" variant="secondary" size="sm" onPress={() => isOpen.set(true)}>
          Look closer
        </Button>
        <p id="pines-status" class="text-sm text-muted">
          {count() === 0 ? "Not seen yet" : count() === 1 ? "Seen once" : `Seen ${count()} times`}
        </p>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Pines />
    </div>
  );
}
