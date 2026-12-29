import { bigStep } from "@rivetjs/cdk/keys";
import { ENERGY_DAY, energyDotPlace } from "@rivetjs/cdk/energy-flow";
import { computed, untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useEnergy } from "./context.ts";

const SLOTS = energyFlowVariants();
/** A step of the slider: half an hour, in milliseconds. */
const STEP = 3_600_000 / 2;

/** Props of `EnergyFlow.Day`, the curves under the picture. */
export type EnergyFlowDayProps = ElementProps<"div">;

/** Sun and use of the whole day, and the time under a finger. */
export const EnergyFlowDay = (props: EnergyFlowDayProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "onPointerDown"]);
  const { attach, day, label, range, view } = useEnergy("EnergyFlow.Day");
  const past = computed(() => day().part(range().from, Math.min(range().now, range().to)));
  const future = computed(() => day().part(Math.max(range().now, range().from), range().to));
  // From here on the cdk writes the dot and the slider.
  const first = untrack(() => {
    const { from, to } = range();
    const { at, words } = view();
    return {
      dot: energyDotPlace((at - from) / (to - from || 1), day().y(at)),
      text: `${words.time}. ${words.text}`,
      step: Math.round((at - from) / STEP),
    };
  });
  return (
    <div
      data-slot="energy-flow-day"
      {...rest}
      class={composeSlotClassName(SLOTS.day, local.class)}
      data-energy-day=""
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
    >
      <svg
        aria-hidden="true"
        class={SLOTS.curve()}
        preserveAspectRatio="none"
        viewBox={`0 0 ${ENERGY_DAY.width} ${ENERGY_DAY.height}`}
      >
        <g>
          <path class={SLOTS.light()} d={past().sun} />
          <path class={SLOTS.use()} d={past().use} />
        </g>
        <g class={SLOTS.future()}>
          <path class={SLOTS.light()} d={future().sun} />
          <path class={SLOTS.use()} d={future().use} />
        </g>
      </svg>
      <span aria-hidden="true" class={SLOTS.rail()}>
        <span class={SLOTS.dot()} data-energy-dot="" style={{ transform: first.dot }} />
      </span>
      <input
        type="range"
        aria-label={label("day")}
        aria-valuetext={first.text}
        class={SLOTS.input()}
        data-energy-input=""
        max={Math.round((range().to - range().from) / STEP)}
        min={0}
        step={1}
        value={first.step}
        onInput={() => attach()?.input()}
        onKeyDown={(event) => bigStep(event)}
      />
    </div>
  );
};

/** Props of `EnergyFlow.Hours`, the row of hours. */
export type EnergyFlowHoursProps = ElementProps<"span">;

/** The hours under the day. */
export const EnergyFlowHours = (props: EnergyFlowHoursProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { hours } = useEnergy("EnergyFlow.Hours");
  return (
    <span
      aria-hidden="true"
      data-slot="energy-flow-hours"
      {...rest}
      class={composeSlotClassName(SLOTS.hours, local.class)}
    >
      {hours().map((hour) => (
        <span
          class={SLOTS.hour()}
          style={{ left: `${hour.share * 100}%`, "--energy-flow-shift": `${hour.share * -100}%` }}
        >
          {hour.text}
        </span>
      ))}
    </span>
  );
};
