import { cloneWithoutIds } from "../gestures/index.tsx";

/** The labels a second time, in the colours of the fill. */
export interface LabelsCopy {
  /** Puts an up to date copy on the fill. */
  show: () => void;
  /** Takes the copy away, and stops looking at the labels. */
  hide: () => void;
}

/** For the eye only. A copy made at the press and not a second set of labels in the page: names stay single. */
export function createLabelsCopy(labels: HTMLElement | null, place: HTMLElement | null): LabelsCopy {
  let changes: MutationObserver | undefined;
  /** Copies the labels, and copies them again when they change. */
  const show = (): void => {
    if (!labels || !place) return;
    place.replaceChildren(cloneWithoutIds(labels));
    // Words that change meanwhile ("Deleting 3 of 12") change on the fill too.
    changes ??= new MutationObserver(show);
    changes.observe(labels, { attributes: true, characterData: true, childList: true, subtree: true });
  };
  /** Leaves nothing in the place of the copy. */
  const hide = (): void => {
    changes?.disconnect();
    place?.replaceChildren();
  };
  return { show, hide };
}
