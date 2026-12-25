// One tile of a sensor: a finger or keys go back in time, and an alarm that brings the tile forward. Reads its parts by attribute:
//   [data-sensor-group]                      optional: all tiles in it make room for one that has an alarm
//     [data-sensor-tile]                     `data-raised` = its alarm is on (written here, the first value by the server)
//       [data-sensor-name], [data-sensor-value], [data-sensor-note]
//       [data-sensor-plot]                   the time from its left edge to its right one, in every language
//         [data-sensor-line]                 the drawing, pale while `data-reading`
//         [data-sensor-window] > * > *       two windows and a place for a copy of the drawing: the time up to the finger
//         [data-sensor-marks] > *            or marks, one per slot
//         [data-sensor-dot]                  fills the plot; what is seen of it stands in its first corner
//       [data-sensor-pool]                   stands on the floor of the tile and cuts what is in it
//         [data-sensor-water]                slides up from under it; `[data-sensor-wave]` in it move for a moment
//       input[type=range]                    keys and assistive technology
// Written on the tile: `data-lowering` (its alarm is over, it goes back: still before the others), `data-reading`, `data-held`, `data-level`; on the note: `data-level`; on a mark: `data-ahead`.
import { attachDrag, clamp, holderOf, reshaper, setText, springValue, targetOf, type Gesture, type Reshaper } from "../gestures/index.tsx";
import { stopTextSwap, swapText } from "../text-transition/index.tsx";
import type { SensorLevel } from "./curve.ts";
import type { SensorFollower, SensorTime } from "./time.ts";

export interface SensorWords {
  value: string;
  note: string;
  /** Of the value. */
  level?: SensorLevel;
  /** Of the note. */
  noteLevel?: SensorLevel;
}

export interface SensorTileOptions {
  /** Shared by the tiles that go back together. */
  time: SensorTime;
  /** Height of the line at a share of the time, from the top, 0 to 1. */
  y?: (share: number) => number | undefined;
  /** Heights of the marks in pixels. */
  marks?: readonly number[];
  /** What the tile says at an earlier moment. `text` is for a screen reader. */
  words: (share: number) => SensorWords & { text: string };
  /** What it says now. */
  rest: () => SensorWords & { text: string };
  /** The alarm is on: the tile comes forward and cannot be read. */
  isRaised?: boolean;
  /** Water stands in the tile. */
  isFlooded?: boolean;
  /** Share of the time at the finger, `null` when it is now again. Called for the tile that is held. */
  onScrub?: (share: number | null) => void;
}

export interface SensorTileController extends Gesture {
  /** `input` of the range input. */
  input(): void;
  /** `keydown` of the range input: Escape ends. */
  key(event: KeyboardEvent): void;
  /** The focus left. */
  blur(): void;
  /** Data, words or the alarm changed. */
  refresh(): void;
}

/** How far a mark is pulled up at the finger, and how wide the pull is, in pixels. */
const PULL = 9;
const REACH = 11;

const controllers = new WeakMap<HTMLElement, SensorTileController>();
const rooms = new WeakMap<HTMLElement, Reshaper>();
const all = (root: ParentNode, name: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(`[data-sensor-${name}]`)];

/** Tiles that come forward or go back. */
const front = new WeakSet<Element>();
const roomOf = (group: HTMLElement): Reshaper => {
  let room = rooms.get(group);
  if (!room)
    rooms.set(
      group,
      (room = reshaper(group, () => {
        const drawing = ["plot", "hours"].flatMap((name) => all(group, name));
        const words = ["name", "note"].flatMap((name) => all(group, name));
        // For an alarm the drawings fade where they are, they are not stretched.
        const isRow = !!group.querySelector("[data-raised]");
        return {
          surfaces: all(group, "tile"),
          slides: isRow ? words : [...words, ...drawing],
          scales: all(group, "value"),
          // The others have no water.
          feet: all(group, "pool").filter((pool) => front.has(pool.closest("[data-sensor-tile]")!)),
          stays: isRow ? drawing : [],
        };
      })),
    );
  return room;
};

export function attachSensorTile(root: HTMLElement, options: SensorTileOptions): SensorTileController {
  const existing = controllers.get(root);
  if (existing) return existing;
  const part = (name: string): HTMLElement | null => root.querySelector<HTMLElement>(`[data-sensor-${name}]`);
  const plot = part("plot")!;
  const dot = part("dot")!;
  const value = part("value")!;
  const note = part("note")!;
  const input = root.querySelector<HTMLInputElement>("input[type=range]")!;
  const group = root.closest<HTMLElement>("[data-sensor-group]");
  const { time } = options;

  let isRaised = root.hasAttribute("data-raised");
  let isFlooded = root.hasAttribute("data-flooded");
  let isActive = false;
  let width = 0;
  let from = 0;
  let waves: Animation[] = [];

  const flood = springValue(isFlooded ? 1 : 0, {
    precision: 0.004,
    // A little further than its height: the last of it goes quickly.
    pose: (level) => {
      const water = part("water");
      return water ? [[water, { transform: `translateY(${((1 - level) * 103).toFixed(2)}%)` }]] : [];
    },
  });

  const write = (element: HTMLElement, text: string, isCalm: boolean): void => {
    if (isCalm) return swapText(element, text, { animation: "status", hasOwnWidth: true });
    stopTextSwap(element);
    setText(element, text);
  };
  const level = (element: HTMLElement, name: SensorLevel | undefined): void => {
    if (element.getAttribute("data-level") === (name ?? null)) return;
    if (name) element.setAttribute("data-level", name);
    else element.removeAttribute("data-level");
  };
  const speak = (words: SensorWords & { text: string }, isCalm: boolean): void => {
    write(value, words.value, isCalm);
    write(note, words.note, isCalm);
    level(root, words.level);
    level(note, words.noteLevel);
    if (input.getAttribute("aria-valuetext") !== words.text) input.setAttribute("aria-valuetext", words.text);
  };
  const pull = (share: number, isHeld: boolean): void => {
    const marks = part("marks")?.children;
    const heights = options.marks;
    if (!marks || !heights) return;
    for (let i = 0; i < marks.length; i++) {
      const mark = marks[i] as HTMLElement;
      const at = (i + 0.5) / marks.length;
      mark.toggleAttribute("data-ahead", at > share);
      const height = heights[i] ?? 1;
      const near = isHeld ? Math.exp(-((((at - share) * width) / REACH) ** 2)) : 0;
      // None and some are laid out differently: all marks have a scale while somebody holds.
      const scale = near < 0.02 ? (isHeld ? "1" : "") : `1 ${(1 + (near * (height > PULL ? PULL / 2 : PULL)) / height).toFixed(3)}`;
      if (mark.style.scale !== scale) mark.style.scale = scale;
    }
  };

  const copyLine = (): void => part("window")?.firstElementChild?.replaceChildren(part("line")!.cloneNode(true));
  const follower: SensorFollower = {
    pose(share) {
      const y = options.y ? options.y(share) : 1;
      const place = `translate3d(${(share * 100).toFixed(3)}%, ${((y ?? 0) * 100).toFixed(3)}%, 0)`;
      const pose: [HTMLElement, Record<string, string>][] = [[dot, { transform: place, opacity: y === undefined ? "0" : "1" }]];
      const outer = part("window");
      const inner = outer?.firstElementChild as HTMLElement | undefined;
      // A window whose right edge is at the finger, and the drawing back in its place.
      if (inner) {
        pose.push([outer!, { transform: `translate3d(${((share - 1) * 100).toFixed(3)}%, 0, 0)` }]);
        pose.push([inner, { transform: `translate3d(${((1 - share) * 100).toFixed(3)}%, 0, 0)` }]);
      }
      return pose;
    },
    say(share, isReading, isHeld) {
      const wasReading = root.hasAttribute("data-reading");
      if (isReading && !wasReading) {
        // Before the first pull: marks are placed by it.
        width = plot.clientWidth;
        copyLine();
      }
      root.toggleAttribute("data-reading", isReading);
      root.toggleAttribute("data-held", isHeld);
      if (!isRaised) speak(isReading ? options.words(share) : options.rest(), false);
      pull(share, isHeld);
      if (!isReading) {
        part("window")?.firstElementChild?.replaceChildren();
        input.value = input.max;
      }
      if (isActive) options.onScrub?.(isReading ? share : null);
      if (!isReading) isActive = false;
    },
  };
  const leave = time.join(follower);

  const drag = attachDrag(root, {
    axis: "x",
    // As rows, next to a tile that is raised, there is nothing to read.
    canStart: (event) => !isRaised && !group?.querySelector("[data-raised]") && !targetOf(event)?.closest("button, a, [data-sensor-action]"),
    onStart(event) {
      const box = plot.getBoundingClientRect();
      width = box.width;
      from = clamp((event.clientX - box.left) / (width || 1), 0, 1);
      isActive = true;
      time.read(from);
    },
    onMove: ({ x }) => time.read(from + x / (width || 1)),
    onEnd: ({ vx }) => time.release(vx / (width || 1)),
  });

  const swell = (isUp: boolean): void => {
    for (const wave of waves) wave.cancel();
    waves = [];
    flood.to(isUp ? 1 : 0, isUp ? { stiffness: 26, damping: 8 } : { stiffness: 14, damping: 8 });
    if (!flood.isMoving) return;
    // Two waves against each other that lie down.
    waves = all(root, "wave").map((wave, i) => {
      const [start, end] = i % 2 ? ["-50%", "0%"] : ["0%", "-50%"];
      return wave.animate(
        [
          { transform: `translateX(${start}) scaleY(0)`, easing: "ease-out" },
          { transform: `translateX(${i % 2 ? "-42%" : "-8%"}) scaleY(1)`, offset: 0.12, easing: "cubic-bezier(.2, .5, .4, 1)" },
          { transform: `translateX(${end}) scaleY(0)` },
        ],
        { duration: 2600 },
      );
    });
  };
  const raise = (next: boolean): void => {
    isRaised = next;
    input.disabled = next;
    const change = (): void => {
      root.toggleAttribute("data-raised", next);
      root.toggleAttribute("data-lowering", !next);
    };
    if (!group) return void root.toggleAttribute("data-raised", next);
    const room = roomOf(group);
    if (next && !group.style.minHeight) group.style.minHeight = `${group.offsetHeight}px`;
    const settle = (): void => {
      for (const tile of all(group, "tile")) {
        tile.removeAttribute("data-lowering");
        if (!tile.hasAttribute("data-raised")) front.delete(tile);
      }
      if (!group.querySelector("[data-raised]")) group.style.minHeight = "";
    };
    front.add(root);
    room.run(change, { ...(next ? { stiffness: 210, damping: 28 } : { stiffness: 240, damping: 31 }), onRest: settle });
  };

  const self: SensorTileController = {
    press: drag.press,
    cancel() {
      drag.cancel();
      time.release();
    },
    input() {
      width = plot.clientWidth;
      isActive = true;
      time.read(input.valueAsNumber / Number(input.max));
    },
    key(event) {
      if (event.key !== "Escape" || !time.isReading) return;
      event.preventDefault();
      time.release();
    },
    blur() {
      // A finger on the tile takes the focus away too.
      if (isActive) time.release();
    },
    refresh() {
      const next = options.isRaised ?? false;
      if (next !== isRaised) {
        if (next) self.cancel();
        const held = holderOf(root.ownerDocument);
        raise(next);
        // The button that was pressed is gone: the keys go on at the tile.
        if (!next && held && !held.isConnected) input.focus({ preventScroll: true });
      }
      if ((options.isFlooded ?? false) !== isFlooded) swell((isFlooded = !isFlooded));
      if (isRaised || !time.isReading) speak(options.rest(), true);
      // While somebody reads, the next frame says it.
      else copyLine();
      if (!time.isReading) for (const [element, styles] of follower.pose(1)) Object.assign(element.style, styles);
    },
    destroy() {
      drag.destroy();
      flood.stop();
      for (const wave of waves) wave.cancel();
      stopTextSwap(value);
      stopTextSwap(note);
      leave();
      controllers.delete(root);
    },
  };
  controllers.set(root, self);
  return self;
}
