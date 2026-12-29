// Rivet-only. Colors of the charts for things of an app that come and go: whoever stays keeps theirs, whoever comes gets the first one
// that nobody here has. Not a signal: call it untracked.
const COLORS = 6;

export const chartColors = (
  things: () => readonly { readonly id: string; readonly color?: string }[],
): ((thing: { readonly id: string; readonly color?: string }) => string) => {
  const colors = new Map<string, number>();
  return (thing) => {
    if (thing.color) return thing.color;
    if (!colors.has(thing.id)) {
      const present = new Set(things().map(({ id }) => id));
      for (const id of colors.keys()) if (!present.has(id)) colors.delete(id);
      const used = new Set(colors.values());
      let next = Math.max(
        0,
        things().findIndex(({ id }) => id === thing.id),
      );
      if (used.has(next)) for (next = 0; used.has(next);) next++;
      colors.set(thing.id, next);
    }
    return `var(--chart-${(colors.get(thing.id)! % COLORS) + 1})`;
  };
};
