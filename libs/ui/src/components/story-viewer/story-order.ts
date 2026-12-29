import type { Story, StoryItem } from "./types.ts";

/**
 * The stories in the order they had when the viewer opened, each as it is now. So somebody new in front does not push another person
 * into sight, and a story the app took away is shown to its end.
 */
export function createStoryOrder<T extends StoryItem>(stories: () => readonly Story<T>[]) {
  let ids: readonly string[] = [];
  const known = new Map<string, Story<T>>();

  return {
    /** How many stories there were when the viewer opened. */
    count: (): number => ids.length,
    /** The place of a story, or -1 for one that came later. */
    indexOf: (id: string): number => ids.indexOf(id),
    /** The id of the story at a place. */
    idAt: (index: number): string => ids[index]!,
    /** Takes over the present order of the app, for a viewer that opens. */
    renew(): void {
      ids = stories().map((story) => story.id);
    },
    /** The story at a place as it is now, or as it was last. */
    storyAt(index: number): Story<T> {
      const id = ids[index]!;
      const now = stories().find((story) => story.id === id);
      if (now) known.set(id, now);
      return now ?? known.get(id)!;
    },
  };
}
