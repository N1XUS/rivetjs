import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { DeviceTile } from "@rivetjs/ui/device-tile";
import { Coffee, Fan, Tv, WashingMachine } from "lucide";

export const head = { title: "DeviceTile: Group" };

// #region demo
/** Your request to the device goes here. */
const answer = (ms: number, fails = false) =>
  new Promise<void>((resolve, reject) => setTimeout(() => (fails ? reject(new Error("No answer")) : resolve()), ms));
const HOURS = ["0", "6", "12", "Now"];
const TIMES = [15, 30, 60, 120];
/** It is 15:10. */
const clock = (minutes: number) => `${15 + Math.floor((10 + minutes) / 60)}:${String((10 + minutes) % 60).padStart(2, "0")}`;

export function Devices() {
  const coffee = signal(false);
  const coffeeTimer = signal<number | null>(null);
  const washing = signal(true);
  const reminder = signal<number | null>(null);
  const tv = signal(true);
  const tvTimer = signal<number | null>(null);
  const fan = signal(false);
  let isFirst = true;
  return (
    <DeviceTile.Group aria-label="Devices" class="max-w-sm">
      <DeviceTile
        id="coffee"
        name="Coffee"
        icon={<Icon icon={Coffee} />}
        value={coffee()}
        status={coffee() ? "1180 W" : "Off"}
        detail="0.42 kWh today"
        isTimed={coffeeTimer() !== null}
        onChange={async (next) => {
          await answer(420);
          coffee.set(next);
          if (!next) coffeeTimer.set(null);
        }}
      >
        <DeviceTile.History aria-label="Power today" values={[0, 0, 0, 0, 0, 0, 0.2, 1, 0.7, 0, 0, 0.1, 0.5, 0, 0, 0.3]} labels={HOURS} />
        <DeviceTile.Timer
          label={coffeeTimer() === null ? "Switch off after" : `Switches off at ${clock(coffeeTimer()!)}`}
          options={TIMES}
          value={coffeeTimer()}
          onChange={(next) => coffeeTimer.set(next)}
        />
      </DeviceTile>
      <DeviceTile
        id="washing"
        name="Washing"
        icon={<Icon icon={WashingMachine} />}
        value={washing()}
        progress={0.46}
        status={washing() ? "35 min left" : "Paused"}
        detail="Eco 40, done at 15:45"
        onChange={async (next) => {
          await answer(300);
          washing.set(next);
        }}
      >
        <DeviceTile.History aria-label="Power today" values={[0, 0, 0, 0, 0, 0, 0, 0, 0, 0.1, 0, 0, 0, 0.5, 0.9, 1]} labels={HOURS} />
        <DeviceTile.Timer
          label={reminder() === null ? "Remind me after the end" : `Reminds you at ${clock(35 + reminder()!)}`}
          options={TIMES}
          value={reminder()}
          onChange={(next) => reminder.set(next)}
        />
      </DeviceTile>
      <DeviceTile
        id="tv"
        name="TV"
        icon={<Icon icon={Tv} />}
        value={tv()}
        status={tv() ? "82 W" : "Off"}
        detail="0.32 kWh today"
        isTimed={tvTimer() !== null}
        onChange={async (next) => {
          await answer(650);
          tv.set(next);
          if (!next) tvTimer.set(null);
        }}
      >
        <DeviceTile.History aria-label="Power today" values={[0.4, 0.1, 0, 0, 0, 0, 0, 0.2, 0.1, 0, 0, 0, 0.2, 0.1, 0.4, 0.5]} labels={HOURS} />
        <DeviceTile.Timer
          label={tvTimer() === null ? "Switch off after" : `Switches off at ${clock(tvTimer()!)}`}
          options={TIMES}
          value={tvTimer()}
          onChange={(next) => tvTimer.set(next)}
        />
      </DeviceTile>
      <DeviceTile
        id="fan"
        name="Air cleaner"
        icon={<Icon icon={Fan} />}
        value={fan()}
        status={fan() ? "38 W" : "Off"}
        onChange={async (next) => {
          // It does not answer the first time.
          const fails = isFirst;
          isFirst = false;
          await answer(fails ? 1300 : 500, fails);
          fan.set(next);
        }}
      />
    </DeviceTile.Group>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Devices />
    </div>
  );
}
