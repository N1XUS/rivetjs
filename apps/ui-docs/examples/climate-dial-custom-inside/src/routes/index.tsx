import { ClimateDial } from "@rivetjs/ui/climate-dial";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Droplets, Wind } from "lucide";

export const head = { title: "ClimateDial: Custom inside" };

// #region demo
export function Laundry() {
  const isAiring = signal(false);
  return (
    <ClimateDial class="max-w-sm" label="Laundry temperature" defaultValue={19} room={18}>
      <ClimateDial.Light />
      <ClimateDial.Dial>
        <ClimateDial.Inside />
        <button
          id="air"
          type="button"
          aria-pressed={isAiring() ? "true" : "false"}
          class="flex cursor-pointer items-center gap-1 rounded-full bg-default px-2.5 py-1 text-xs font-medium"
          onClick={() => isAiring.set(!isAiring())}
        >
          <Icon icon={isAiring() ? Wind : Droplets} size={14} />
          {isAiring() ? "Airing" : "61 %"}
        </button>
      </ClimateDial.Dial>
      <ClimateDial.Stepper />
    </ClimateDial>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Laundry />
    </div>
  );
}
