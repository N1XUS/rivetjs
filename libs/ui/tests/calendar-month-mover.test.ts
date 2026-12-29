// What a calendar does while the module that moves its months is on its way.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const { monthMover } = await import("../src/components/calendar/month-mover.ts");

type Load = Parameters<typeof monthMover>[0];
type Attach = Awaited<ReturnType<Load>>;

/** A module that comes when `arrive` is called, and writes down what it is told. */
function lateModule() {
  const log: string[] = [];
  let arrive!: (isMissing?: boolean) => Promise<void>;
  let loads = 0;
  const attach = ((_state: unknown, options: { isDisabled?: boolean }) => {
    log.push(`attach ${options.isDisabled ? "off" : "on"}`);
    return {
      grid: (source: { name: string }) => (log.push(`grid ${source.name}`), (key: string) => (log.push(`rows ${source.name} ${key}`), undefined)),
      press: () => (log.push("press"), false),
      retitle: (isBack: boolean) => log.push(`retitle ${isBack}`),
      end: () => log.push("end"),
      still: (is: boolean) => log.push(`still ${is}`),
      isMoving: true,
      destroy: () => log.push("destroy"),
    };
  }) as unknown as Attach;
  const load: Load = () => {
    loads++;
    return new Promise((resolve, reject) => {
      arrive = async (isMissing) => {
        if (isMissing) reject(new Error("offline"));
        else resolve(attach);
        await new Promise((done) => setTimeout(done, 0));
      };
    });
  };
  return { load, log, arrive: (isMissing?: boolean) => arrive(isMissing), loads: () => loads };
}
/** The first input in a calendar that moves. The page listens for it once. */
async function touch() {
  const calendar = document.createElement("div");
  calendar.setAttribute("data-calendar-motion", "");
  document.body.append(calendar);
  calendar.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  calendar.remove();
  await new Promise((done) => setTimeout(done, 0));
}
const state = {} as never;
const grid = (name: string) => ({ name }) as never;

test("calendar motion: grids, their rows and a calendar that stands still are handed to a module that comes late", async () => {
  const { load, log, arrive, loads } = lateModule();
  const motion = monthMover(load).move({})(state);
  const first = motion.grid(grid("a"));
  motion.grid(grid("b"));
  first("2026-08");
  first("2026-09");
  motion.still(true);
  assert.equal(motion.press({} as never), true);
  assert.equal(motion.isMoving, false);
  assert.equal(loads(), 0);
  await touch();
  assert.equal(loads(), 1);
  assert.deepEqual(log, []);
  await arrive();
  assert.deepEqual(log, ["attach on", "still true", "grid a", "rows a 2026-09", "grid b"]);
  first("2026-10");
  assert.equal(motion.press({} as never), false);
  assert.equal(motion.isMoving, true);
  motion.destroy();
  assert.deepEqual(log.slice(5), ["rows a 2026-10", "press", "destroy"]);
});

test("calendar motion: a calendar that went away before the module came gets none", async () => {
  const { load, log, arrive } = lateModule();
  const motion = monthMover(load).move({})(state);
  await touch();
  motion.destroy();
  await arrive();
  assert.deepEqual(log, []);
});

test("calendar motion: switched off it loads nothing, and asks at the first change after it was switched on", async () => {
  const { load, log, arrive, loads } = lateModule();
  let isDisabled = true;
  const motion = monthMover(load).move({
    get isDisabled() {
      return isDisabled;
    },
  })(state);
  const rows = motion.grid(grid("a"));
  rows("2026-08");
  await touch();
  assert.equal(loads(), 0);
  isDisabled = false;
  rows("2026-09");
  await touch();
  rows("2026-10");
  await touch();
  assert.equal(loads(), 1);
  await arrive();
  assert.deepEqual(log, ["attach on", "grid a", "rows a 2026-10"]);
});

test("calendar motion: without the module months change and nothing moves", async () => {
  const { load, log, arrive } = lateModule();
  const motion = monthMover(load).move({})(state);
  const rows = motion.grid(grid("a"));
  await touch();
  await arrive(true);
  assert.equal(rows("2026-09"), undefined);
  assert.equal(motion.press({} as never), true);
  motion.destroy();
  assert.deepEqual(log, []);
});
