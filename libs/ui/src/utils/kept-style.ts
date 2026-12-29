// Rivet-only. Custom properties that a cdk behaviour writes, inside a `style` that also has live parts: when the live part changes, the
// whole object is made again, and these must keep what the element shows by now instead of going back to the first picture.
export const keptStyle = (element: HTMLElement | null | undefined, first: Record<string, string>): Record<string, string> => {
  if (!element) return first;
  const kept: Record<string, string> = {};
  for (const name in first) kept[name] = element.style.getPropertyValue(name) || first[name]!;
  return kept;
};
