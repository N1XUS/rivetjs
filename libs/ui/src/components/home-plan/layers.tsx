import { tick } from "@rivetjs/cdk/gestures";
import { floorOfRoom, isHouse } from "@rivetjs/cdk/home-plan";
import type { HomeThing } from "@rivetjs/cdk/home-plan";
import { sharedLetters } from "@rivetjs/cdk/text-transition";
import { computed, untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { useHomeContext } from "./context.ts";
import { isLayerShown } from "./layer-types.ts";
import type { HomePlanLayer, HomePlanPin } from "./layer-types.ts";
import { SLOTS } from "./slots.ts";

/** Props of one thing or one pin of a layer. */
interface LayerPartProps {
  /** Its place in the layers of the app, as `layer:index`. */
  id: string;
}

/** Splits an id into the place of the layer and the place inside it. */
const placeOf = (id: string): [layer: number, index: number] => id.split(":").map(Number) as [number, number];

/** The ids of everything of one kind in all layers. `pick` gives the list of a layer, `isWanted` leaves some out. */
const idsIn = <Item,>(
  layers: readonly HomePlanLayer[],
  pick: (layer: HomePlanLayer) => readonly Item[] | undefined,
  isWanted: (item: Item) => boolean = () => true,
): string[] =>
  layers.flatMap((layer, i) =>
    (pick(layer) ?? []).flatMap((item, index) => (isWanted(item) ? [`${i}:${index}`] : [])),
  );

/** What your layers have besides their drawing: buttons on things with `onPress`, and pins. */
export const HomePlanLayers = (): JSX.Element => {
  const { layers } = useHomeContext("HomePlan.Layers");
  /** Things that can be pressed. */
  const things = (): string[] =>
    idsIn(
      layers(),
      (layer) => layer.things,
      (thing) => thing.onPress !== undefined,
    );
  /** Plates and markup of the app. */
  const pins = (): string[] => idsIn(layers(), (layer) => layer.pins);
  return (
    <>
      <For each={things()} by={(id) => id}>
        {(id) => <LayerThing id={id()} />}
      </For>
      <For each={pins()} by={(id) => id}>
        {(id) => <LayerPin id={id()} />}
      </For>
    </>
  );
};

/** The button on a drawn thing. The canvas cuts it to the shape of the thing. */
const LayerThing = (props: LayerPartProps): JSX.Element => {
  const { home, layers, opened, whole } = useHomeContext("HomePlan.Layers");
  /** The layer it is drawn in. */
  const layer = (): HomePlanLayer | undefined => layers()[placeOf(props.id)[0]];
  /** The thing as the app gave it. */
  const thing = (): HomeThing | undefined => layer()?.things?.[placeOf(props.id)[1]];
  /** What a screen reader hears. */
  const label = (): string | undefined => {
    const given = thing()?.label;
    return typeof given === "function" ? given() : given;
  };
  /** Whether it is seen: its layer is shown, on the floor and in the room that are looked at. */
  const isHere = (): boolean => {
    const one = thing();
    if (!one || !isLayerShown(layer()!) || home.isWhole()) return false;
    if (opened() !== null && opened() !== one.room) return false;
    const house = whole();
    if (!isHouse(house)) return true;
    const own =
      one.room === undefined ? house.floors.find(({ id }) => id === one.floor) : floorOfRoom(house, one.room);
    return (own ?? house.floors[0])?.id === home.floor()?.id;
  };
  return (
    <button
      type="button"
      aria-label={label()}
      class={SLOTS.thing()}
      data-home-plan-thing={props.id}
      data-slot="home-plan-thing"
      hidden={!isHere()}
      onClick={() => {
        tick(8);
        untrack(thing)?.onPress?.({ room: untrack(opened), openRoom: home.openRoom });
        home.redraw();
      }}
    />
  );
};

/** A plate or markup of the app at a point of the home. It stays inside the card. */
const LayerPin = (props: LayerPartProps): JSX.Element => {
  const { home, layers } = useHomeContext("HomePlan.Layers");
  /** The layer it comes and goes with. */
  const layer = (): HomePlanLayer | undefined => layers()[placeOf(props.id)[0]];
  /** The pin as the app gave it. */
  const pin = (): HomePlanPin | undefined => layer()?.pins?.[placeOf(props.id)[1]];
  /** What stands on the plate. */
  const text = (): string | undefined => {
    const given = pin()?.text;
    return typeof given === "function" ? given() : given;
  };
  /** The markup of the app. Followed on its own: an app that gives other layers gives other pins in the same places. */
  const own = computed(() => pin()?.children);
  /** Whether its layer is hidden or its floor is not looked at. */
  const isAway = (): boolean => {
    const floors = home.floors();
    const own = floors.find(({ id }) => id === pin()?.floor) ?? floors[0];
    return !layer() || !isLayerShown(layer()!) || home.isWhole() || own !== home.floor();
  };
  return (
    <div
      class={SLOTS.marker()}
      data-at={pin()?.at.join(" ")}
      data-away={isAway() ? "true" : undefined}
      data-floor={pin()?.floor}
      data-height={pin()?.height}
      data-home-plan-marker=""
      data-inside=""
      data-layer={placeOf(props.id)[0]}
      data-slot="home-plan-pin"
      style={{ "--left": pin()?.at[0], "--top": pin()?.at[1] }}
    >
      {own()?.() ?? (
        <TextSwapRoot animation={sharedLetters} class="home-plan__pin">
          {text()}
        </TextSwapRoot>
      )}
    </div>
  );
};
