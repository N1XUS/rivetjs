import { attachDrag, clamp, controlIn, holderOf, targetOf } from "../gestures/index.tsx";
import { createParts } from "./parts.ts";
import { createReader } from "./reader.ts";
import { bringForward, hasAlarm, sendBack } from "./room.ts";
import type { SensorTileController, SensorTileOptions } from "./types.ts";
import { createWater } from "./water.ts";
import { createWords } from "./words.ts";

const controllers = new WeakMap<HTMLElement, SensorTileController>();

/** One tile of a sensor: a finger or keys go back in time, an alarm brings it forward. Its parts are listed in CLAUDE.md. */
export function attachSensorTile(root: HTMLElement, options: SensorTileOptions): SensorTileController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const document = root.ownerDocument;
  const { time } = options;
  const group = root.closest<HTMLElement>("[data-sensor-group]");
  const parts = createParts(root);
  // Without one there are no keys, and everything else works.
  const input = (parts.find("input") as HTMLInputElement | null) ?? document.createElement("input");
  const words = createWords(root, parts, input, options);

  let isRaised = root.hasAttribute("data-raised");
  let isFlooded = root.hasAttribute("data-flooded");
  /** Where the finger took the time, as a share of it. */
  let start = 0;

  const water = createWater(parts, isFlooded);
  const reader = createReader(root, parts, options, {
    say(share) {
      if (!isRaised) words.say(share, false);
    },
    onRest() {
      input.value = input.max;
    },
  });

  /* Reading --------------------------------------------------------------------------------------- */

  /** Whether a press may read. As rows, next to a tile that is raised, there is nothing to read. */
  const canRead = (event: PointerEvent): boolean => {
    const target = targetOf(event);
    if (isRaised || hasAlarm(group)) return false;
    return !controlIn(target, root) && !target?.closest("[data-sensor-action]");
  };
  const leave = time.join(reader.follower);
  const drag = attachDrag(root, {
    axis: "x",
    canStart: canRead,
    onStart(event) {
      const box = parts.plot.getBoundingClientRect();
      reader.begin(box.width);
      start = clamp(reader.shareOf(event.clientX - box.left), 0, 1);
      time.read(start);
    },
    onMove: ({ x }) => time.read(start + reader.shareOf(x)),
    onEnd: ({ vx }) => time.release(reader.shareOf(vx)),
  });

  /** Lets go of a finger and lets the time go back to now. */
  const stopReading = (): void => {
    drag.cancel();
    time.release();
  };

  /* The alarm ------------------------------------------------------------------------------------- */

  /** Moves the tile for an alarm that has come or is over. */
  const raise = (next: boolean): void => {
    isRaised = next;
    input.disabled = next;
    if (!group) root.toggleAttribute("data-raised", next);
    else if (next) bringForward(root, group);
    else sendBack(root, group);
  };

  /** Brings the tile forward for a new alarm, or back when it is over. */
  const followAlarm = (): void => {
    const next = options.isRaised ?? false;
    if (next === isRaised) return;
    if (next) stopReading();
    const held = holderOf(document);
    raise(next);
    // The button that was pressed is gone: the keys go on at the tile.
    if (!next && held && !held.isConnected) input.focus({ preventScroll: true });
  };

  /** Lets the water of the alarm come or go. */
  const followWater = (): void => {
    const next = options.isFlooded ?? false;
    if (next === isFlooded) return;
    isFlooded = next;
    water.flood(next);
  };

  const controller: SensorTileController = {
    press: drag.press,
    cancel: stopReading,
    input() {
      reader.begin(parts.plot.clientWidth);
      time.read(input.valueAsNumber / Number(input.max));
    },
    key(event) {
      if (event.key !== "Escape" || !time.isReading) return;
      event.preventDefault();
      time.release();
    },
    blur() {
      // A finger on the tile takes the focus away too.
      if (reader.isActive()) time.release();
    },
    refresh() {
      followAlarm();
      followWater();
      if (isRaised || !time.isReading) words.say(null, true);
      // While somebody reads, the next frame says it.
      else reader.copyLine();
      if (!time.isReading) reader.showNow();
    },
    destroy() {
      drag.destroy();
      water.destroy();
      words.destroy();
      leave();
      controllers.delete(root);
    },
  };
  controllers.set(root, controller);
  return controller;
}
