import { tick } from "@rivetjs/cdk/gestures";
import { computed, signal, untrack } from "@rivetjs/reactivity";

/** Stands for the settings of all zones, where a zone would be named by its id. */
export const ALL = "*";

/** Which settings are open: those of a zone, those of all (`ALL`), or none. */
export interface SettingsView {
  /** Id of the zone whose settings are open, `ALL`, or `null` for none. */
  view(): string | null;
  /** The settings that are written: the open ones, and while they close the last ones. */
  page(): string | null;
  /** Whether any settings are open now. */
  isOpen(): boolean;
  /** Opens the settings of a zone or of all, or closes them with `null`. */
  open(next: string | null): void;
  /** Opens the settings of a zone, or closes them when they are open. */
  flip(zone: string): void;
}

/** Holds which settings are open. At first there are none. */
export function createSettingsView(): SettingsView {
  const view = signal<string | null>(null);
  let last: string | null = null;
  const page = computed(() => (last = view() ?? last));
  /** Opens other settings, with a tick under the finger. */
  const open = (next: string | null): void => {
    tick(8);
    view.set(next);
  };
  const settingsView: SettingsView = {
    view: () => view(),
    page: () => page(),
    isOpen: () => view() !== null,
    open,
    flip: (zone) => open(untrack(view) === zone ? null : zone),
  };
  return settingsView;
}

/**
 * Moves the focus when the settings take the place of the map, or the other way round. On the side that goes it would fall out of the
 * component, and Escape with it.
 */
export function createFocusMove(
  first: string | null,
): (next: string | null, settings: HTMLElement | undefined, map: HTMLElement | undefined) => void {
  let shown = first;
  return (next, settings, map) => {
    if (next === shown || !settings) return;
    const zone = next ?? shown;
    shown = next;
    const [comes, goes] = next === null ? [map, settings] : [settings, map];
    const { activeElement, body } = settings.ownerDocument;
    // Safari gives a pressed button no focus: it is on the body then.
    const isNowhere = !activeElement || activeElement === body;
    if (!comes || (!isNowhere && !goes?.contains(activeElement))) return;
    comes.inert = false;
    const target = next === null ? findZoneButton(comes, zone) : comes;
    // The ring is for keys: from nowhere it was a finger on the ground.
    target?.focus({ preventScroll: true, ...(isNowhere ? { focusVisible: false } : {}) } as FocusOptions);
  };
}

/** The button of a zone on the map. */
const findZoneButton = (map: HTMLElement, zone: string | null): HTMLElement | undefined =>
  [...map.querySelectorAll<HTMLElement>("[data-home-map-part]")].find(
    (part) => part.dataset.homeMapPart === zone,
  );
