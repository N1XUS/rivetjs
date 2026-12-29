import { signal, untrack } from "@rivetjs/reactivity";
import { sharedLetters } from "@rivetjs/cdk/text-transition";
import { clientEffect } from "@rivetjs/runtime/dom";
import { Icon } from "@rivetjs/kit/icon";
import { HomePlan } from "@rivetjs/ui/home-plan";
import { NumberStepper } from "@rivetjs/ui/number-stepper";
import { Segment } from "@rivetjs/ui/segment";
import { TextSwap } from "@rivetjs/ui/text-swap";
import { ToggleButton } from "@rivetjs/ui/toggle-button";
import { ToggleButtonGroup } from "@rivetjs/ui/toggle-button-group";
import { DoorOpen, Flame, House, Lamp } from "lucide";

import { createHeating } from "../heating.ts";
import { HOUSE } from "../house.ts";
import { createHeatingLayer } from "../layer.ts";

export const head = { title: "HomePlan: Heating" };

// #region demo
const ON = { ceiling: 0.55, floor: 0.7, pendant: 0.85, hall: 0.3, night: 0.5, landing: 0.35, easel: 0.8, livingBlind: 0.6, bedroomBlind: 0 };
const states = Object.fromEntries(Object.entries(ON).map(([id, value]) => [id, { value }]));
const degrees = (value: number) => `${value.toFixed(1)}°`;

const Reading = (props: { name: string; value: string }) => (
  <div class="flex flex-col-reverse">
    <dt class="text-xs text-muted">{props.name}</dt>
    <dd class="m-0 text-base leading-5 font-semibold tabular-nums">{props.value}</dd>
  </div>
);

export function WarmHouse() {
  const mode = signal("light");
  const isHeating = () => mode() === "heating";
  const place = signal<Set<string | number>>(new Set(["home"]));
  const room = signal<string | null>(null);
  const heating = createHeating();
  const layers = [createHeatingLayer(heating, isHeating)];
  const zone = () => (isHeating() ? heating.zoneOf(room() ?? undefined) : undefined);

  // The water only runs while somebody looks at it.
  clientEffect(
    () => {
      if (!isHeating()) return;
      untrack(heating.start);
      const clock = setInterval(() => void heating.step(0.1), 100);
      return () => clearInterval(clock);
    },
    { when: "interaction" },
  );
  const roomText = ({ id }: { id: string }) => {
    if (!isHeating()) return undefined;
    if (id === "utility") return `${heating.boiler().out}°`;
    const one = heating.zoneOf(id);
    return one && degrees(one.degrees());
  };
  const isBoiler = () => isHeating() && room() === "utility";
  const floorText = (floor: { id: string } | undefined) => {
    const count = heating.running(floor?.id);
    if (count) return `Heating ${count} ${count === 1 ? "room" : "rooms"}`;
    return heating.isOff() ? "Heating off" : "All rooms warm";
  };
  return (
    <div class="flex w-full max-w-md flex-col gap-3">
      <Segment aria-label="What the house shows" class="w-full *:flex-1" selectedKey={mode}>
        <Segment.Item id="light">
          <Icon icon={Lamp} />
          Light
        </Segment.Item>
        <Segment.Item id="heating">
          <Icon icon={Flame} />
          Heating
        </Segment.Item>
      </Segment>
      <HomePlan
        id="house"
        class={isHeating() ? "[--home-plan-dot:#e05c32]" : undefined}
        plan={HOUSE}
        room={room}
        states={states}
        layers={layers}
        roomText={roomText}
        floorText={isHeating() ? floorText : undefined}
      >
        <HomePlan.Floors />
        <HomePlan.Rooms>
          {(room) => (
            <>
              <HomePlan.Room room={room()} />
              <HomePlan.RoomTag room={room()}>
                {(state) => (
                  <TextSwap animation={sharedLetters} class="tabular-nums">
                    {[state.room()?.name, state.text()].filter(Boolean).join(" ")}
                  </TextSwap>
                )}
              </HomePlan.RoomTag>
            </>
          )}
        </HomePlan.Rooms>
        <HomePlan.Stairs />
        <HomePlan.Layers />
        <HomePlan.Title />
        <HomePlan.BackButton />
        <HomePlan.Controls />
        <HomePlan.FloorRail>
          <HomePlan.FloorPicker>
            {(floor) => <HomePlan.FloorButton floor={floor()} isLit={isHeating() ? heating.running(floor().id) > 0 : undefined} />}
          </HomePlan.FloorPicker>
          <HomePlan.WholeButton />
        </HomePlan.FloorRail>
        {zone() ? (
          <HomePlan.Overlay class="flex items-end p-4">
            <NumberStepper
              id="dial"
              aria-label="Temperature"
              class="rounded-full bg-overlay shadow-overlay"
              minValue={5}
              maxValue={28}
              step={0.5}
              value={zone()!.target()}
              onChange={(value) => heating.aim(zone()!, value)}
            >
              <NumberStepper.Group>
                <NumberStepper.DecrementButton />
                <NumberStepper.Value format={(value) => degrees(value ?? 0)} />
                <NumberStepper.IncrementButton />
              </NumberStepper.Group>
            </NumberStepper>
          </HomePlan.Overlay>
        ) : isBoiler() ? (
          <HomePlan.Overlay class="flex items-end p-4">
            <dl id="boiler" class="m-0 flex h-13 items-center gap-4.5 rounded-full bg-overlay px-4.5 shadow-overlay">
              <Reading name="out" value={`${heating.boiler().out}°`} />
              <Reading name="back" value={`${heating.boiler().back}°`} />
              <Reading name="bar" value={heating.boiler().bar.toFixed(1)} />
            </dl>
          </HomePlan.Overlay>
        ) : (
          <HomePlan.ZoomControls />
        )}
      </HomePlan>
      <ToggleButtonGroup
        aria-label="Who is there"
        disallowEmptySelection
        fullWidth
        isDetached
        selectedKeys={place}
        selectionMode="single"
        onSelectionChange={(keys) => heating.setAway(keys.has("away"))}
      >
        <ToggleButton id="home">
          <Icon icon={House} />
          At home
        </ToggleButton>
        <ToggleButton id="away">
          <Icon icon={DoorOpen} />
          Away
        </ToggleButton>
      </ToggleButtonGroup>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <WarmHouse />
    </div>
  );
}
