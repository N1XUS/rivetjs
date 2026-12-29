// When a HomePlan draws its layers again: after a signal they have read, and only then. The house itself is a stand-in that counts pictures.
import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { batch, signal } from "@rivetjs/reactivity";
import type { HomeHouseOptions } from "@rivetjs/cdk/home-plan/house";

const house = vi.hoisted(() => ({ options: undefined as HomeHouseOptions | undefined, wakes: 0, isDestroyed: false }));
vi.mock("@rivetjs/cdk/home-plan/house", () => ({
  attachHomeHouse(_element: HTMLElement, options: HomeHouseOptions) {
    house.options = options;
    house.wakes = 0;
    house.isDestroyed = false;
    return { wake: () => house.wakes++, destroy: () => (house.isDestroyed = true) };
  },
}));
const { attachHouse } = await import("../src/components/home-plan/house-engine.ts");
const start = () => attachHouse({} as HTMLElement, { plan: { rooms: [], walls: [], lamps: [] }, states: {}, room: null } as unknown as HomeHouseOptions);

test("a signal that a picture has read asks for one more picture, one it has not read does not", () => {
  const [read, other] = [signal(1), signal(1)];
  const home = start();
  const seen: number[] = [];
  house.options!.track!(() => seen.push(read()));
  assert.deepEqual([seen, house.wakes], [[1], 0], "drawn once, at once");
  other.set(2);
  assert.equal(house.wakes, 0);
  read.set(2);
  assert.equal(house.wakes, 1);
  house.options!.track!(() => seen.push(read()));
  assert.deepEqual([seen, house.wakes], [[1, 2], 1]);
  home.destroy();
});

test("what the last picture did not read any more is forgotten", () => {
  const [isShown, value] = [signal(true), signal(1)];
  const home = start();
  const draw = () => house.options!.track!(() => void (isShown() && value()));
  draw();
  isShown.set(false);
  draw();
  const { wakes } = house;
  value.set(2);
  assert.equal(house.wakes, wakes);
  home.destroy();
});

test("a picture inside of a batch is drawn before the batch ends", () => {
  const home = start();
  let pictures = 0;
  batch(() => {
    house.options!.track!(() => pictures++);
    assert.equal(pictures, 1);
  });
  assert.equal(pictures, 1, "and not a second time after it");
  home.destroy();
});

test("options stay live, after destroy nothing is asked", () => {
  const value = signal(1);
  let room: string | null = null;
  const home = attachHouse(
    {} as HTMLElement,
    {
      get room() {
        return room;
      },
    } as unknown as HomeHouseOptions,
  );
  room = "a";
  assert.equal(house.options!.room, "a");
  house.options!.track!(() => void value());
  home.destroy();
  value.set(2);
  assert.deepEqual([house.wakes, house.isDestroyed], [0, true]);
});
