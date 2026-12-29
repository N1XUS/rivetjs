/** Writes styles that are only there while something moves. */
export type Dress = (element: HTMLElement, styles: Record<string, string>) => void;

/** Keeps what the app had written inline, so that nothing of ours stays on an element. */
export function createWardrobe() {
  const dressed = new Map<HTMLElement, Map<string, string>>();
  /** Writes the styles, after a first look at what was there. */
  const dress: Dress = (element, styles) => {
    const before = dressed.get(element) ?? new Map<string, string>();
    dressed.set(element, before);
    for (const name in styles) {
      if (!before.has(name)) before.set(name, element.style.getPropertyValue(name));
      element.style.setProperty(name, styles[name]!);
    }
  };
  return {
    dress,
    /** Puts back every inline value that `dress` replaced. */
    undress(): void {
      for (const [element, before] of dressed)
        for (const [name, value] of before) element.style.setProperty(name, value);
      dressed.clear();
    },
  };
}
