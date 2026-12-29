import { Icon } from "@rivetjs/kit/icon";
import { LayeredCard } from "@rivetjs/ui/layered-card";
import { Droplet } from "lucide";

export const head = { title: "LayeredCard: Custom Ring and Bar" };

// #region demo
const PLACES = ["Kitchen, 21 l", "Bath, 74 l", "Washing machine, 48 l", "Garden, 120 l", "Second bath, 0 l", "Cellar, 3 l"];

export function Water() {
  const read = () => new Promise((resolve) => setTimeout(resolve, 900));
  return (
    <LayeredCard
      class="mx-auto h-dvh w-full max-w-md"
      peek="50cqh"
      onRefresh={read}
      labels={{ refresh: "Read the meter", refreshing: "Reading the meter", updated: "Read just now" }}
      indicator={
        <span class="opacity-[calc(0.3+var(--layered-card-pull,0)*0.7)]">
          <Icon icon={Droplet} size={20} class="fill-current" />
        </span>
      }
      bar={() => (
        <>
          <span>266 litres today</span>
          <LayeredCard.Close aria-label="Let the card down" />
        </>
      )}
    >
      <LayeredCard.Back class="bg-accent-soft p-6 pt-14">
        <p class="text-sm text-muted">Today</p>
        <p class="text-4xl font-semibold tracking-tight">266 litres</p>
      </LayeredCard.Back>
      <LayeredCard.Card>
        <LayeredCard.Title>Where it went</LayeredCard.Title>
        <ul class="px-6 pb-6 text-sm">
          {PLACES.map((place) => (
            <li class="border-t border-separator py-4">{place}</li>
          ))}
        </ul>
      </LayeredCard.Card>
    </LayeredCard>
  );
}
// #endregion

export default Water;
