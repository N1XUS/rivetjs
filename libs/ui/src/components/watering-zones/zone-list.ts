import type { WateringZone } from "@rivetjs/cdk/watering";
import { computed } from "@rivetjs/reactivity";

/** The zones by their ids, so that lanes stay when only minutes change. */
export interface ZoneList {
  /** The ids: another list only when a zone comes, goes or moves. */
  ids(): readonly string[];
  /** Follows one zone by its id. A lane that goes keeps its zone until it is gone. */
  follow(id: string): () => WateringZone;
}

/** Makes the list. A `<For>` would keep lanes too when one goes, and costs every page 5.7 KB. */
export function createZoneList(
  findZone: (id: string) => WateringZone | undefined,
  zones: () => readonly WateringZone[],
): ZoneList {
  const list = computed(() => JSON.stringify(zones().map((zone) => zone.id)));
  const lastSeen = new Map<string, WateringZone>();
  const zoneList: ZoneList = {
    ids: () => JSON.parse(list()) as string[],
    follow: (id) => () => {
      const zone = findZone(id);
      if (zone) lastSeen.set(id, zone);
      return zone ?? lastSeen.get(id) ?? { id, name: id, minutes: 0 };
    },
  };
  return zoneList;
}
