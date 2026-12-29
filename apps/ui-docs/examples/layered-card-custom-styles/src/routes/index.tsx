import { LayeredCard } from "@rivetjs/ui/layered-card";
import pine from "../assets/cover-pine.jpg?image";

export const head = { title: "LayeredCard: Tailwind CSS" };

// #region demo
export function Trail() {
  return (
    <LayeredCard class="mx-auto h-dvh w-full max-w-md [--layered-card-background:var(--color-stone-900)] [--layered-card-radius:16px]" isSelectable>
      <LayeredCard.Back>
        <img src={pine.src} alt="Fog over a pine forest" class="size-full object-cover" />
      </LayeredCard.Back>
      <LayeredCard.Card class="text-stone-100">
        <LayeredCard.Title>
          {() => (
            <LayeredCard.Trigger class="justify-center font-serif text-2xl">
              {() => (
                <>
                  <LayeredCard.Handle class="w-16 bg-stone-600" />
                  <LayeredCard.Label>Ridge trail</LayeredCard.Label>
                </>
              )}
            </LayeredCard.Trigger>
          )}
        </LayeredCard.Title>
        <p class="px-6 pb-6 text-stone-300">
          Eleven kilometres with 420 m of climbing. The spring after the second bridge is the last water. In autumn the fog often stays until noon, so start
          late and take a lamp for the way back.
        </p>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
// #endregion

export default Trail;
