import { batch, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { TvRemote } from "@rivetjs/ui/tv-remote";
import { FILMS } from "../films.ts";

export const head = { title: "TvRemote: Shelves From Outside" };

// #region demo
export function Shelves() {
  const focused = signal({ row: 0, column: 0 });
  const isOpen = signal(false);
  const last = () =>
    batch(() => {
      focused.set({ row: 0, column: FILMS.length - 1 });
      isOpen.set(true);
    });
  return (
    <TvRemote id="tv" class="max-w-sm" name="Living room TV">
      <TvRemote.Screen>
        <TvRemote.Shelves
          aria-label="Screen"
          rows={[{ title: "Films", items: FILMS }]}
          focused={focused()}
          onFocusedChange={(place) => focused.set(place)}
          isOpen={isOpen()}
          onOpenChange={(next) => isOpen.set(next)}
        />
      </TvRemote.Screen>
      <TvRemote.Controls />
      <TvRemote.Keys>
        <TvRemote.BackKey />
      </TvRemote.Keys>
      <div class="flex items-center justify-between text-sm">
        <span id="said">
          {FILMS[focused().column]!.title}
          {isOpen() ? ", open" : ""}
        </span>
        <Button id="last" size="sm" variant="secondary" onPress={last}>
          Play the last one
        </Button>
      </div>
    </TvRemote>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Shelves />
    </div>
  );
}
