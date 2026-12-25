// `@rivetjs/cdk/device`: what is true, what was asked, what got no answer; and scenes on top of it.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDevice, createScenes, deviceFace, isSameValue, sceneStep, wantedOf } from "../device/index.tsx";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const after = <T>(ms: number, value?: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value as T), ms));
const never = () => new Promise<void>(() => {});

describe("deviceFace", () => {
  it("is pale while something is asked, red without an answer, else full", () => {
    expect(deviceFace({ value: 1 })).toBe("ok");
    expect(deviceFace({ value: 1, asked: 2 })).toBe("asked");
    expect(deviceFace({ value: 1, asked: 1 })).toBe("ok");
    expect(deviceFace({ value: 1, isUnanswered: true })).toBe("unanswered");
    expect(deviceFace({ value: 1, asked: 2, isUnanswered: true })).toBe("asked");
  });

  it("knows what the control stands on, also when that is off", () => {
    expect(wantedOf({ value: true, asked: false })).toBe(false);
    expect(wantedOf({ value: 3 })).toBe(3);
    expect(isSameValue({ a: [1] }, { a: [1] })).toBe(true);
    expect(isSameValue(null, {})).toBe(false);
  });
});

describe("createDevice", () => {
  it("keeps the truth apart from the wish until the device answers", async () => {
    const lamp = createDevice({ value: 0, send: () => after<void>(200) });
    const asked = lamp.ask(0.6);
    expect(lamp.state()).toEqual({ value: 0, asked: 0.6 });
    await vi.advanceTimersByTimeAsync(200);
    expect(await asked).toBe(true);
    expect(lamp.state()).toEqual({ value: 0.6 });
  });

  it("gives readers away, so that no control can write what is true", () => {
    const lamp = createDevice({ value: 0, send: never });
    for (const reader of [lamp.value, lamp.asked, lamp.isUnanswered, lamp.state]) expect("set" in reader).toBe(false);
  });

  it("takes what the device says it did", async () => {
    const lamp = createDevice({ value: 0, send: () => after(10, 0.59) });
    void lamp.ask(0.6);
    await vi.advanceTimersByTimeAsync(10);
    expect(lamp.value()).toBe(0.59);
  });

  it("goes back to the truth when it is refused, and asks again on retry", async () => {
    let isBroken = true;
    const lamp = createDevice({ value: 0, send: () => (isBroken ? Promise.reject(new Error("offline")) : Promise.resolve()) });
    expect(await lamp.ask(1)).toBe(false);
    expect(lamp.state()).toEqual({ value: 0, isUnanswered: true });
    isBroken = false;
    const again = lamp.retry();
    expect(lamp.state()).toEqual({ value: 0, asked: 1 });
    expect(await again).toBe(true);
    expect(lamp.state()).toEqual({ value: 1 });
  });

  it("does not wait longer than the timeout, and believes a late answer", async () => {
    let answer = () => {};
    let signal: AbortSignal | undefined;
    const lamp = createDevice<number>({
      value: 0,
      timeout: 500,
      send: (_, abort) => {
        signal = abort;
        return new Promise<void>((resolve) => (answer = resolve));
      },
    });
    const asked = lamp.ask(1);
    await vi.advanceTimersByTimeAsync(500);
    expect(await asked).toBe(false);
    expect(signal?.aborted).toBe(true);
    expect(lamp.isUnanswered()).toBe(true);
    answer();
    await vi.advanceTimersByTimeAsync(0);
    expect(lamp.state()).toEqual({ value: 1 });
  });

  it("sends one request at a time and only the newest of the rest", async () => {
    const sent: number[] = [];
    const lamp = createDevice({ value: 0, send: (value: number) => (sent.push(value), after<void>(100)) });
    for (const value of [1, 2, 3, 4]) void lamp.ask(value);
    await vi.advanceTimersByTimeAsync(100);
    expect(lamp.state()).toEqual({ value: 1, asked: 4 });
    await vi.advanceTimersByTimeAsync(100);
    expect(sent).toEqual([1, 4]);
    expect(lamp.state()).toEqual({ value: 4 });
  });

  it("does not send again what is already on its way", async () => {
    const send = vi.fn((_: number) => after<void>(100));
    const lamp = createDevice({ value: 0, send });
    void lamp.ask(1);
    await vi.advanceTimersByTimeAsync(10);
    void lamp.ask(2);
    void lamp.ask(1);
    await vi.advanceTimersByTimeAsync(300);
    expect(send).toHaveBeenCalledTimes(1);
    expect(lamp.state()).toEqual({ value: 1 });
  });

  it("asks nothing for what is true already, and forgets the failure", async () => {
    const send = vi.fn(() => Promise.reject(new Error("offline")));
    const lamp = createDevice<number>({ value: 0, send });
    await lamp.ask(1);
    expect(await lamp.ask(0)).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    expect(lamp.state()).toEqual({ value: 0 });
  });

  it("listens to the switch on the wall", () => {
    const lamp = createDevice({ value: false, send: never });
    lamp.report(true);
    expect(lamp.state()).toEqual({ value: true });
    void lamp.ask(false);
    lamp.report(true);
    expect(lamp.state()).toEqual({ value: true, asked: false });
    lamp.report(false);
    expect(lamp.state()).toEqual({ value: false });
  });
});

describe("createScenes", () => {
  const home = (broken: Record<string, boolean> = {}) => {
    const device = (name: string) =>
      createDevice({ value: 0.2, send: () => (broken[name] ? after<void>(50).then(() => Promise.reject(new Error("offline"))) : after<void>(50)) });
    const sofa = device("sofa");
    const desk = device("desk");
    const door = device("door");
    const steps = (a: number, b: number, c: number) => [sceneStep("Sofa", sofa, a), sceneStep("Desk", desk, b), sceneStep("Door", door, c)];
    const set = createScenes({ movie: { name: "Movie night", steps: steps(0.1, 0, 0) }, day: { name: "Day", steps: steps(1, 1, 1) } });
    return { sofa, desk, door, set, ...set.scenes, broken };
  };

  it("asks one device after another and counts the answers", async () => {
    const { movie, sofa, desk } = home();
    const run = movie.start();
    expect(movie.steps()).toEqual(["asked", "asked", "asked"]);
    await vi.advanceTimersByTimeAsync(0);
    expect(sofa.asked()).toBe(0.1);
    expect(desk.asked()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(94);
    expect(desk.asked()).toBeUndefined();
    expect(movie.done()).toBe(1);
    await vi.advanceTimersByTimeAsync(400);
    expect(await run).toBe(true);
    expect(movie.steps()).toEqual(["done", "done", "done"]);
    expect([movie.isOn(), movie.isRunning(), movie.isChanged()]).toEqual([true, false, false]);
  });

  it("is on only while the home looks like it, however that came about", async () => {
    const { movie, sofa, desk, door } = home();
    void movie.start();
    await vi.advanceTimersByTimeAsync(500);
    void sofa.ask(0.8);
    expect([movie.isOn(), movie.isChanged()]).toEqual([false, true]);
    expect(movie.steps()).toEqual(["rest", "rest", "rest"]);
    void sofa.ask(0.1);
    expect([movie.isOn(), movie.isChanged()]).toEqual([true, false]);

    const other = home();
    for (const device of [other.sofa, other.desk, other.door]) device.report(1);
    expect(other.day.isOn()).toBe(true);
    void [desk, door];
  });

  it("names the one that did not answer, stays on, and asks only that one again", async () => {
    const { movie, sofa, broken } = home({ desk: true });
    const run = movie.start();
    await vi.advanceTimersByTimeAsync(500);
    expect(await run).toBe(false);
    expect(movie.steps()).toEqual(["done", "unanswered", "done"]);
    expect(movie.isOn()).toBe(true);
    expect(movie.unanswered()).toEqual(["Desk"]);
    broken.desk = false;
    const spy = vi.spyOn(sofa, "ask");
    const again = movie.retry();
    await vi.advanceTimersByTimeAsync(100);
    expect(await again).toBe(true);
    expect(spy).not.toHaveBeenCalled();
    expect(movie.unanswered()).toEqual([]);
  });

  it("gives way to the next scene, and the first one ends", async () => {
    const { set, movie, day, door } = home();
    const first = movie.start();
    await vi.advanceTimersByTimeAsync(100);
    const second = day.start();
    expect(await first).toBe(false);
    expect([movie.isRunning(), movie.isOn(), day.isRunning()]).toEqual([false, false, true]);
    await vi.advanceTimersByTimeAsync(600);
    expect(await second).toBe(true);
    expect(set.latest()).toBe(day);
    expect(door.value()).toBe(1);
    void movie.start();
    set.stop();
    expect([movie.isOn(), movie.isRunning()]).toEqual([false, false]);
  });
});
