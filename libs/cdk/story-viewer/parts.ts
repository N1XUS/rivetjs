/** The elements of a viewer. They stay the same as long as it is attached, only the pages come and go. */
export interface StoryParts {
  /** The dialog that is cut out of the face and dragged by a finger. */
  readonly frame: HTMLElement;
  /** Holds the frame and brings it to a face outside of it. */
  readonly mover: HTMLElement;
  /** Holds the pages of the people in sight. */
  readonly pages: HTMLElement;
  /** The dark behind a frame that does not fill the window. */
  readonly veil: HTMLElement | null;
  /** Finds the page of a person, `null` until the app has drawn it. */
  pageOf(story: number | undefined): HTMLElement | null;
}

/** Collects the parts of a viewer by their attributes. */
export function createParts(layer: HTMLElement): StoryParts {
  /** Finds one part by the name in its `data-story-…` attribute. */
  const find = (name: string): HTMLElement | null => layer.querySelector<HTMLElement>(`[data-story-${name}]`);
  const known = new Map<number, HTMLElement>();

  /** Searches only once per page: a spring asks for both pages with every value. */
  const pageOf = (story: number | undefined): HTMLElement | null => {
    if (story === undefined) return null;
    const last = known.get(story);
    if (last?.isConnected && last.dataset.storyPage === String(story)) return last;
    known.delete(story);
    const page = find(`page="${story}"`);
    if (page) known.set(story, page);
    return page;
  };

  return {
    frame: find("frame")!,
    mover: find("mover")!,
    pages: find("pages")!,
    veil: find("veil"),
    pageOf,
  };
}
