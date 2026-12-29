import { pullOf } from "./parts.ts";
import type { SceneParts } from "./parts.ts";
import type { Read } from "./tracks.ts";
import type { MovingPart, ScenesOptions } from "./types.ts";

/** What the progress of a pull is read from. */
interface Running {
  /** The scene that is shown, or on its way. */
  scene(): string;
  /** The shapes that are on their way, none at rest. */
  moving(): MovingPart[];
  /** Value of a track at this moment. */
  read: Read;
}

/** Tells an app how far a pull is, see `createProgress`. */
export type Progress = ReturnType<typeof createProgress>;

/** Reports a pull while the finger moves it, and until it rests, to those who asked. */
export function createProgress(parts: SceneParts, options: ScenesOptions, running: () => Running) {
  /** Heights of the parts that are pulled, at `0` and at `1`. */
  const heights = new Map<HTMLElement, [from: number, to: number]>();
  let frame = 0;

  /** Tells the app and writes the number on the part. */
  const report = (part: HTMLElement, progress: number): void => {
    part.style.setProperty("--scene-progress", progress.toFixed(3));
    options.onProgress?.(progress, part);
  };

  /** Reports parts that stand at one end of their pull. */
  const reportRest = (scene: string): void => {
    for (const part of parts.parts()) {
      const pull = pullOf(part);
      if (pull && (scene === pull.from || scene === pull.to)) report(part, scene === pull.to ? 1 : 0);
    }
  };

  /** Reports now, and in every frame until the change rests. */
  const follow = (): void => {
    if (!options.onProgress) return;
    const { scene, moving, read } = running();
    if (!moving().length) return reportRest(scene());
    for (const { part, box } of moving()) {
      const [from, to] = heights.get(part) ?? [0, 0];
      if (from !== to) report(part, (read(box.h) - from) / (to - from));
    }
    frame = requestAnimationFrame(follow);
  };

  return {
    follow,
    /** Reports what the finger has done, if somebody asked. */
    pulled(part: HTMLElement, progress: number): void {
      if (options.onProgress) report(part, progress);
    },
    /** Remembers how high the part is at both ends of its pull. */
    begin: (part: HTMLElement, from: number, to: number): void => void heights.set(part, [from, to]),
    /** Forgets pulls that do not lead to `scene`: on the way to a third one there is nothing to report. */
    keepFor(scene: string): void {
      for (const part of heights.keys()) {
        const pull = pullOf(part);
        if (pull && (scene === pull.from || scene === pull.to)) continue;
        heights.delete(part);
        part.style.removeProperty("--scene-progress");
      }
    },
    /** Forgets all pulls, the change has ended. */
    clear: (): void => heights.clear(),
    /** Asks for no more frames. */
    stop: (): void => cancelAnimationFrame(frame),
  };
}
