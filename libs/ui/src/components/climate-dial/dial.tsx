import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { StatusLine } from "../../utils/status-line.tsx";
import { RadialDialRoot } from "../radial-dial/root.tsx";
import { RadialDialBelow, RadialDialValue } from "../radial-dial/value.tsx";
import { useClimate } from "./context.ts";
import type { ClimateDialState } from "./context.ts";
import { ClimateDialDay } from "./day.tsx";

const SLOTS = climateDialVariants();

/** Props of `ClimateDial.Dial`, the ring with the number in it. */
export interface ClimateDialDialProps extends ElementProps<"div"> {
  /** In the middle of the ring, below the number. @default Inside */
  children?: PartChildren<ClimateDialState>;
}

/** The ring: a dial, and at rest the day. */
export const ClimateDialDial = (props: ClimateDialDialProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const {
    change,
    climate,
    day,
    finish,
    formatNumber,
    hand,
    labels,
    props: root,
    range,
    turns,
  } = useClimate("ClimateDial.Dial");
  return (
    <div data-slot="climate-dial-dial" {...rest} class={composeSlotClassName(SLOTS.stage, local.class)}>
      <div
        class={SLOTS.ring()}
        style={turns()}
        onPointerDownCapture={(event) => hand.down(event)}
        onPointerUpCapture={(event) => hand.up(event)}
        onPointerCancelCapture={() => hand.up()}
        onPointerEnter={(event) => hand.over(event)}
        onPointerLeave={() => hand.out()}
      >
        <RadialDialRoot
          aria-label={labels().dial ?? root.label}
          class={SLOTS.dial()}
          color="var(--climate-dial-tone)"
          formatLabel={() => ""}
          formatValue={formatNumber()}
          isDisabled={root.isDisabled}
          isSilent={root.isSilent}
          max={range().max}
          min={range().min}
          step={range().step}
          stepsPerMark={1}
          value={() => climate.wanted()}
          valueText={(value) => climate.format(value)}
          onChange={change}
          onChangeEnd={finish}
        >
          <RadialDialValue />
          <RadialDialBelow>
            {local.children === undefined ? <ClimateDialInside /> : renderChildren(local.children, climate)}
          </RadialDialBelow>
        </RadialDialRoot>
        <i
          aria-hidden="true"
          class={SLOTS.dot()}
          data-slot="climate-dial-dot"
          hidden={climate.room() === undefined}
        />
        {day.isThere() ? <ClimateDialDay /> : null}
      </div>
    </div>
  );
};

/** Props of `ClimateDial.Inside`, the line in the middle of the ring. */
export interface ClimateDialInsideProps extends ElementProps<"span"> {
  /** What stands in its place. @default "Room 19.5°" */
  children?: PartChildren<ClimateDialState>;
}

/** The line below the number. Buttons and switches in it keep their presses. */
export const ClimateDialInside = (props: ClimateDialInsideProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { climate, inside } = useClimate("ClimateDial.Inside");
  return (
    <span data-slot="climate-dial-room" {...rest} class={composeSlotClassName(SLOTS.inside, local.class)}>
      {local.children === undefined ? (
        <StatusLine words={inside()} />
      ) : (
        renderChildren(local.children, climate)
      )}
    </span>
  );
};
