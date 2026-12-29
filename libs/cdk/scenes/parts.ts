import { ownParts } from "../gestures/index.tsx";
import { measureShape, placeOf } from "./measure.ts";
import type { Shape } from "./measure.ts";
import type { Pull } from "./types.ts";

/** Selector of one shape. */
const PART = "[data-scene-part]";
/** Selector of one scene. */
const SCENE = "[data-scene-name]";
/** What has to come or go for the module to look again. */
export const SCENE_OR_PART = `${SCENE}, ${PART}`;

/** The elements of the scenes, see `createParts`. */
export type SceneParts = ReturnType<typeof createParts>;

/** Names a scene shows under, there can be several. */
export const namesOf = (scene: HTMLElement): string[] => (scene.dataset.sceneName ?? "").split(" ");

/** Tells whether this scene shows under `name`. */
export const isNamed = (scene: HTMLElement, name: string): boolean => namesOf(scene).includes(name);

/** The shape a scene belongs to. */
export const partOf = (scene: HTMLElement): HTMLElement => scene.closest<HTMLElement>(PART)!;

/** The two scenes a finger can pull this part between, if any. */
export const pullOf = (part: HTMLElement): Pull | undefined => {
  const [from, to] = part.dataset.scenePull?.split(" ") ?? [];
  return from && to ? { from, to } : undefined;
};

/** Finds the parts by attribute. Scenes and parts may come and go, so `find` looks again. */
export function createParts(root: HTMLElement) {
  /** Elements of this root, not those of scenes inside of it. */
  const own = (selector: string): HTMLElement[] => ownParts(root, "[data-scenes]", selector);
  let parts = own(PART);
  let scenes = own(SCENE);

  return {
    root,
    view: root.ownerDocument.defaultView!,
    shapesHost: own("[data-scenes-shapes]")[0],
    status: own("[data-scenes-status]")[0],
    /** The shapes that are there now. */
    parts: (): HTMLElement[] => parts,
    /** The scenes that are there now, hidden ones too. */
    scenes: (): HTMLElement[] => scenes,

    /** Looks again for parts and scenes. */
    find(): void {
      parts = own(PART);
      scenes = own(SCENE);
    },

    /** Lays out only the scenes of this name. */
    show(name: string): void {
      root.dataset.scene = name;
      for (const each of scenes) {
        each.hidden = !isNamed(each, name);
        each.inert = false;
      }
    },

    /** Reads the scenes that are laid out. */
    measure(): Shape[] {
      const place = placeOf(root);
      return scenes.filter((each) => !each.hidden).map((each) => measureShape(partOf(each), each, place));
    },
  };
}
