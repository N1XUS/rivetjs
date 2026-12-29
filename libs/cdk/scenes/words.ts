import { isNamed } from "./parts.ts";
import type { SceneParts } from "./parts.ts";

/** Labels of these scenes in one sentence. */
const wordsOf = (scenes: HTMLElement[]): string =>
  scenes
    .map((each) => each.dataset.sceneLabel)
    .filter(Boolean)
    .join(", ");

/** Says what is on show in the live region. `scene` is the name of it. */
export function createWords({ status, scenes }: SceneParts, scene: () => string) {
  /** The scenes on show now. */
  const shown = (): HTMLElement[] => scenes().filter((each) => !each.hidden && isNamed(each, scene()));

  // The name of what is on show has changed: another song, one more minute.
  const renamed = new MutationObserver((records) => {
    const text = wordsOf(shown().filter((each) => records.some((record) => record.target === each)));
    if (text && status!.textContent !== text) status!.textContent = text;
  });

  return {
    /** Listens for another label on this scene. */
    watch(each: HTMLElement): void {
      if (status) renamed.observe(each, { attributes: true, attributeFilter: ["data-scene-label"] });
    },
    /** Says what came in. A scene that showed under the previous name too is no news. */
    announce(previous: string): void {
      const text = wordsOf(shown().filter((each) => !isNamed(each, previous)));
      if (status && text) status.textContent = text;
    },
    /** Stops listening for new labels. */
    destroy: (): void => renamed.disconnect(),
  };
}
