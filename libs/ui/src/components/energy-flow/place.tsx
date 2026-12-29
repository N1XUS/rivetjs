import type { EnergyPlace } from "@rivetjs/cdk/energy-flow";
import { Icon } from "@rivetjs/kit/icon";
import { computed, createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { BatteryMedium, Car, House, Sun, UtilityPole } from "lucide";

import { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useEnergy } from "./context.ts";

const SLOTS = energyFlowVariants();
const ICONS = { sun: Sun, battery: BatteryMedium, grid: UtilityPole, home: House, car: Car } as const;

/** What a function in `Place` or one of its pieces gets to draw it. */
export interface EnergyFlowPlaceState {
  /** Which of the places it is. */
  place: () => EnergyPlace;
  /** Kilowatts. Below zero while a battery helps, or power is sold. */
  value: () => number;
  /** The same in words: "2.4 kW". */
  text: () => string;
  /** How full a battery is, 0 to 1. */
  store: () => number | undefined;
  /** How full it is in words: "80%". */
  storeText: () => string | undefined;
  /** Whether nothing goes through it. */
  isIdle: () => boolean;
  /** Icon, value and name, as we draw them. */
  defaultChildren: () => Content;
}

const PlaceContext = createContext<EnergyFlowPlaceState | null>(null);

/** Gives a piece the place it stands in, and names the piece when there is none. */
const usePlace = (part: string): EnergyFlowPlaceState => {
  const place = useContext(PlaceContext);
  if (!place) throw new Error(`${part} outside EnergyFlow.Place`);
  return place;
};

/** Props of `EnergyFlow.Place`, one circle of the picture. */
export interface EnergyFlowPlaceProps extends ElementProps<"div"> {
  /** Which one it is, from the function child of `Picture`. */
  place: EnergyPlace;
  /** What stands in the circle: 64 px, for the home 76. @default PlaceIcon, PlaceValue and PlaceName */
  children?: PartChildren<EnergyFlowPlaceState>;
}

/** A place power comes from or goes to. */
export const EnergyFlowPlace = (props: EnergyFlowPlaceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "place", "style"]);
  const { amountOf, layout, view } = useEnergy("EnergyFlow.Place");
  const state: EnergyFlowPlaceState = {
    place: () => local.place,
    value: () => amountOf(local.place),
    text: () => view().words.values[local.place] ?? "",
    store: () => (local.place === "battery" ? view().moment.store : undefined),
    storeText: () => (local.place === "battery" ? view().words.store : undefined),
    isIdle: () => view().words.idle.has(local.place),
    defaultChildren: () => (
      <>
        <EnergyFlowPlaceIcon />
        <EnergyFlowPlaceValue />
        <EnergyFlowPlaceName />
      </>
    ),
  };
  /** Where its middle is in the picture. */
  const spot = (): Record<string, string> => {
    const { height, places, width } = layout();
    const at = places[local.place];
    if (!at) return { display: "none" };
    return { left: `${(at[0] / width) * 100}%`, top: `${(at[1] / height) * 100}%` };
  };
  return (
    <div
      data-slot="energy-flow-place"
      {...rest}
      class={composeSlotClassName(SLOTS.place, local.class)}
      data-energy-place={local.place}
      data-idle={untrack(state.isIdle) ? "" : undefined}
      style={{ ...styleOf(local.style), ...spot() }}
    >
      <Provider token={PlaceContext} value={state}>
        {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
      </Provider>
    </div>
  );
};

/** Props of `PlaceIcon`, `PlaceValue` and `PlaceName`. */
export interface EnergyFlowPlacePieceProps extends ElementProps<"span"> {
  /** What stands in its place. @default what the piece is named after */
  children?: PartChildren<EnergyFlowPlaceState>;
}

/** The picture of a place, for the eye only. */
export const EnergyFlowPlaceIcon = (props: EnergyFlowPlacePieceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const place = usePlace("EnergyFlow.PlaceIcon");
  return (
    <span aria-hidden="true" {...rest} class={composeSlotClassName(SLOTS.icon, local.class)}>
      {local.children === undefined ? (
        <Icon icon={ICONS[untrack(place.place)]} />
      ) : (
        renderChildren(local.children, place)
      )}
    </span>
  );
};

/** The power at a place. Without children its box keeps its size, so a new number lays out nothing else. */
export const EnergyFlowPlaceValue = (props: EnergyFlowPlacePieceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const place = usePlace("EnergyFlow.PlaceValue");
  return (
    <span
      {...rest}
      class={composeSlotClassName(SLOTS.value, local.class)}
      data-energy-value={local.children === undefined ? "" : undefined}
    >
      {local.children === undefined ? untrack(place.text) : renderChildren(local.children, place)}
    </span>
  );
};

/** The name under the circle. For a battery how full it is. */
export const EnergyFlowPlaceName = (props: EnergyFlowPlacePieceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { label } = useEnergy("EnergyFlow.PlaceName");
  const place = usePlace("EnergyFlow.PlaceName");
  const hasStore = computed(() => place.storeText() !== undefined);
  /** The name of the place in words. */
  const name = (): string => label(place.place());
  return (
    <span {...rest} class={composeSlotClassName(SLOTS.name, local.class)} data-energy-name="">
      {local.children === undefined ? (
        <>
          {hasStore() ? <span class={SLOTS.hidden()}>{`${name()} `}</span> : name()}
          {hasStore() ? (
            <span class={SLOTS.store()} data-energy-store="">
              {untrack(place.storeText)}
            </span>
          ) : null}
        </>
      ) : (
        renderChildren(local.children, place)
      )}
    </span>
  );
};
