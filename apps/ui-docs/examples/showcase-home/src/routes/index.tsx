import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { BlindControl } from "@rivetjs/ui/blind-control";
import { Button } from "@rivetjs/ui/button";
import { ClimateDial } from "@rivetjs/ui/climate-dial";
import { DoorLock } from "@rivetjs/ui/door-lock";
import { HomePlan } from "@rivetjs/ui/home-plan";
import { LightPad } from "@rivetjs/ui/light-pad";
import { LightTile } from "@rivetjs/ui/light-tile";
import { SceneButton } from "@rivetjs/ui/scene-button";
import { Sheet } from "@rivetjs/ui/sheet";
import { Clapperboard, LampCeiling, LampDesk, LampFloor, Lightbulb, Moon, Palette, Sunrise } from "lucide";

import pine from "../../../_assets/cover-pine.jpg";
import { HOME } from "../home.ts";
import { createHouse, DAY, type House } from "../house.ts";

export const head = { title: "Home" };

const ICONS: Record<string, typeof Lightbulb> = { ceiling: LampCeiling, bed: LampCeiling, hall: LampCeiling, reading: LampDesk };
const ROOMS: Record<string, { lamps: string[]; blind?: string }> = {
  living: { lamps: ["ceiling"], blind: "livingBlind" },
  kitchen: { lamps: ["pendant"], blind: "kitchenBlind" },
  bedroom: { lamps: ["bed", "reading"], blind: "bedroomBlind" },
  hall: { lamps: ["hall"] },
  bath: { lamps: ["bath"] },
};
const nameOf = (id: string) => HOME.rooms.find((room) => room.id === id)!.name;
const APPEAR = "transition-opacity duration-(--motion-enter-duration) ease-(--motion-enter-ease) motion-reduce:transition-none starting:opacity-0";

/** Home, with nobody in a room: scenes and the door. */
function Everything(props: { house: House }) {
  const { door, scenes } = props.house;
  return (
    <div class={`flex flex-col gap-3 ${APPEAR}`}>
      <SceneButton.Group aria-label="Scenes">
        <SceneButton id="morning" scene={scenes.scenes.morning} icon={<Icon icon={Sunrise} />} />
        <SceneButton id="movie" scene={scenes.scenes.movie} icon={<Icon icon={Clapperboard} />} />
        <SceneButton id="night" scene={scenes.scenes.night} icon={<Icon icon={Moon} />} />
      </SceneButton.Group>
      <SceneButton.Status id="status" scenes={scenes}>
        Everything answers
      </SceneButton.Status>
      <FrontDoor door={door} />
    </div>
  );
}

function FrontDoor(props: { door: House["door"] }) {
  return (
    <DoorLock
      id="door"
      class="rounded-3xl bg-surface p-6"
      size="sm"
      label="Front door"
      relockAfter={12}
      value={props.door.value}
      asked={props.door.asked}
      isUnanswered={props.door.isUnanswered}
      onChange={(isLocked) => void props.door.ask(isLocked)}
      onRetry={() => void props.door.retry()}
    />
  );
}

/** One room: its lamps, its warmth, its blind. */
function Room(props: { house: House; id: string; onColor: () => void }) {
  const { house, id } = props;
  const { floor } = house;
  const { lamps, blind } = ROOMS[id]!;
  const heat = house.heat[id];
  const motor = blind ? house.blinds[blind]! : undefined;
  const lampName = (lamp: string) => HOME.lamps!.find((item) => item.id === lamp)!.name;
  return (
    <div id="room" class={`flex flex-col gap-3 ${APPEAR}`}>
      <div role="group" aria-label={`Lights, ${nameOf(id)}`} class="grid grid-cols-2 gap-3">
        {id === "living" ? (
          <div class="relative">
            <LightTile
              id="floor"
              label="Floor lamp"
              icon={<Icon icon={LampFloor} />}
              tone={floor.wanted().tone}
              value={() => floor.value().brightness ?? 1}
              asked={() => floor.asked()?.brightness}
              isUnanswered={floor.isUnanswered}
              onChange={(value) => void house.shine(value)}
              onRetry={() => void floor.retry()}
            />
            <Button
              isIconOnly
              id="color"
              size="sm"
              variant="tertiary"
              aria-label="Color of the floor lamp"
              class="absolute end-2 top-2"
              onPress={props.onColor}
            >
              <Icon icon={Palette} />
            </Button>
          </div>
        ) : null}
        {lamps.map((lamp) => {
          const device = house.lamps[lamp]!;
          return (
            <LightTile
              id={lamp}
              class={lamps.length === 1 && id !== "living" ? "col-span-2" : undefined}
              shape={lamps.length === 1 && id !== "living" ? "row" : "square"}
              label={lampName(lamp)}
              icon={<Icon icon={ICONS[lamp] ?? Lightbulb} />}
              value={device.value}
              asked={device.asked}
              isUnanswered={device.isUnanswered}
              onChange={(value) => void device.ask(value)}
              onRetry={() => void device.retry()}
            />
          );
        })}
      </div>
      {heat ? (
        <ClimateDial
          id="climate"
          label={`Temperature, ${nameOf(id)}`}
          plan={DAY}
          room={heat.room()}
          time={19.6}
          value={heat.value}
          asked={heat.asked}
          isUnanswered={heat.isUnanswered}
          onChangeEnd={(value) => void heat.ask(value)}
          onRetry={() => void heat.retry()}
        />
      ) : null}
      {motor ? (
        <BlindControl
          id="blind"
          label={`Blind, ${nameOf(id)}`}
          view={pine}
          value={motor.value}
          asked={motor.asked}
          isUnanswered={motor.isUnanswered}
          onChange={(value) => void motor.ask(value)}
          onRetry={() => void motor.retry()}
        />
      ) : null}
      {id === "hall" ? <FrontDoor door={house.door} /> : null}
    </div>
  );
}

export default function Home() {
  const house = createHouse();
  const room = signal<string | null>(null);
  const isColorOpen = signal(false);
  const degrees = (id: string) => (house.heat[id] ? `${house.heat[id].room().toFixed(1)}°` : undefined);
  const summary = () => {
    const count = house.lightsOn();
    return `${count === 0 ? "No lights" : count === 1 ? "1 light" : `${count} lights`} on, door ${house.door.value() ? "locked" : "unlocked"}`;
  };
  return (
    <main class="mx-auto grid min-h-dvh max-w-5xl items-start gap-4 px-4 py-5 md:grid-cols-2 md:gap-6 md:py-10">
      <div class="flex flex-col gap-4 md:sticky md:top-10">
        <header>
          <h1 class="m-0 text-2xl font-semibold">{room() ? nameOf(room()!) : "Home"}</h1>
          <p id="summary" class="m-0 text-sm text-muted">
            {summary()}
          </p>
        </header>
        <HomePlan
          id="home"
          plan={HOME}
          daylight={0.35}
          room={room}
          roomText={(item) => degrees(item.id)}
          states={house.states()}
          onDevicePress={(id) => (id === "door" ? undefined : house.toggle(id))}
        />
      </div>
      {room() ? <Room house={house} id={room()!} onColor={() => isColorOpen.set(true)} /> : <Everything house={house} />}

      <Sheet isOpen={isColorOpen()} onOpenChange={(isOpen) => isColorOpen.set(isOpen)}>
        <Sheet.Backdrop>
          <Sheet.Content>
            <Sheet.Dialog aria-label="Light of the floor lamp">
              <Sheet.Handle />
              <Sheet.Body class="pb-5">
                <LightPad
                  id="pad"
                  label="Floor lamp"
                  value={house.floor.value}
                  asked={house.floor.asked}
                  isUnanswered={house.floor.isUnanswered}
                  onChange={(light) => void house.floor.ask(light)}
                  onRetry={() => void house.floor.retry()}
                />
              </Sheet.Body>
            </Sheet.Dialog>
          </Sheet.Content>
        </Sheet.Backdrop>
      </Sheet>
    </main>
  );
}
