// Which section of a list is being read: the one under its top edge. One passive scroll listener, at most one look per frame, nothing
// at rest. Not an IntersectionObserver: it is silent while the same section stays there, and at the end of a list that is not enough.

export interface SectionWatch {
  /** The rail took the list there. At its end the list cannot bring a short section to the top; it counts as read all the same. */
  reach(section: string): void;
  /** Other sections are in the list. */
  refresh(): void;
  destroy(): void;
}

/** `onChange` gets the `data-index-section` that is under the top edge of the target (or of the page), at first and when it is another one. */
export function watchSections(document: Document, onChange: (section: string) => void, target?: () => HTMLElement | null | undefined): SectionWatch {
  const list = target?.() ?? null;
  const view = document.defaultView!;
  const heard: EventTarget = list ?? document;
  const scroller = list ?? (document.scrollingElement as HTMLElement);
  let sections: HTMLElement[] = [];
  let current: string | undefined;
  let reached: string | undefined;
  let frame = 0;

  const report = (section: string | undefined): void => {
    if (section === undefined || section === current) return;
    current = section;
    onChange(section);
  };
  const look = (): void => {
    frame = 0;
    if (!sections.length || sections.some((section) => !section.isConnected))
      sections = [...(list ?? document).querySelectorAll<HTMLElement>("[data-index-section]")];
    if (!sections.length) return;
    if (scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 1) reached = undefined;
    const line = (list ? list.getBoundingClientRect().top + list.clientTop : 0) + (parseFloat(getComputedStyle(scroller).scrollPaddingTop) || 0) + 1;
    // The last one that begins above the line.
    let low = 0;
    for (let high = sections.length - 1; low < high;) {
      const middle = (low + high + 1) >> 1;
      if (sections[middle]!.getBoundingClientRect().top <= line) low = middle;
      else high = middle - 1;
    }
    report(reached ?? sections[low]!.dataset.indexSection);
  };
  const ask = (): void => {
    frame ||= view.requestAnimationFrame(look);
  };
  heard.addEventListener("scroll", ask, { passive: true });
  look();
  return {
    reach(section) {
      reached = section;
      report(section);
    },
    refresh() {
      sections = [];
      ask();
    },
    destroy() {
      view.cancelAnimationFrame(frame);
      heard.removeEventListener("scroll", ask);
    },
  };
}
