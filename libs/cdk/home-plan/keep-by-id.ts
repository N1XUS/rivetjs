import type { HomeRoom } from "./plan.ts";

/** Changes a record to these ids: what is known stays as it is, what is new is made, the rest is ended and goes. */
export function keepOnly<T>(
  all: Record<string, T>,
  ids: readonly string[],
  make: (id: string) => T,
  end?: (gone: T) => void,
): void {
  for (const id of Object.keys(all)) {
    if (ids.includes(id)) continue;
    end?.(all[id]!);
    delete all[id];
  }
  for (const id of ids) all[id] ??= make(id);
}

/** The ids of a list, nothing for a list that is not there. */
export const idsOf = (list: readonly Pick<HomeRoom, "id">[] | undefined): string[] =>
  (list ?? []).map(({ id }) => id);
