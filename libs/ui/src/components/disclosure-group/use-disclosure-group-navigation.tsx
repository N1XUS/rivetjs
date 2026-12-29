// Ported from HeroUI v3.2.6 packages/react/src/components/disclosure-group/use-disclosure-group-navigation.ts (Apache-2.0,
// © 2025 NextUI Inc.; modified).
import type { Key } from "@rivetjs/cdk/collections/types";

/** What the buttons for the previous and the next section need to know. */
export interface UseDisclosureGroupNavigationProps {
  /** The open sections of the group: the signal that you also give to the group, or a set. */
  expandedKeys: Set<Key> | (() => Set<Key>);
  /** The `id`s of all sections, in the order in which they stand. */
  itemIds: string[];
  /** Gets the sections that should be open after a press. Write them into your signal. */
  onExpandedChange: (keys: Set<Key>) => void;
  /** Whether the section that was open stays open, as in the group. @default false */
  allowsMultipleExpanded?: boolean;
}

/** What the two buttons need: when to be disabled and what to do on a press. */
export interface UseDisclosureGroupNavigationReturn {
  /** The place of the open section, the first one when several are open. 0 when all are closed. */
  currentIndex: () => number;
  /** Whether there is no section before the open one. Give it to the button as `isDisabled`. */
  isPrevDisabled: () => boolean;
  /** Whether there is no section after the last open one. Give it to the button as `isDisabled`. */
  isNextDisabled: () => boolean;
  /** Opens the section before the open one. Give it to the button as `onPress`. */
  onPrevious: () => void;
  /** Opens the section after the last open one, or the first when all are closed. Give it to the button as `onPress`. */
  onNext: () => void;
}

const EMPTY_ITEM_IDS: string[] = [];

/** The open sections now, read from the signal or taken as they are. */
const keysOf = (keys: Set<Key> | (() => Set<Key>)): Set<Key> => (typeof keys === "function" ? keys() : keys);

/** The place of the first open section, of the first one when all are closed, and -1 without sections. */
const indexOf = (itemIds: string[], expandedKeys: Set<Key>): number => {
  const expandedItems = itemIds.filter((id) => expandedKeys.has(id));
  const currentItem = expandedItems.length > 0 ? expandedItems[0] : itemIds[0];

  if (!currentItem) return -1;

  return itemIds.indexOf(currentItem);
};

/** The place of the last open section, and -1 when all are closed. */
const lastIndexOf = (itemIds: string[], expandedKeys: Set<Key>): number =>
  itemIds.reduce((last, id, index) => (expandedKeys.has(id) ? index : last), -1);

/**
 * Opens the section before the first open one, or after the last open one, and does nothing at the ends.
 * When all are closed, the next one is the first.
 */
const step = (props: UseDisclosureGroupNavigationProps, itemIds: string[], delta: -1 | 1): void => {
  const expandedKeys = keysOf(props.expandedKeys);
  const from = delta < 0 ? indexOf(itemIds, expandedKeys) : lastIndexOf(itemIds, expandedKeys);
  const item = itemIds[from + delta];

  if (!item) return;

  if (props.allowsMultipleExpanded ?? false) {
    const newKeys = new Set(expandedKeys);

    newKeys.add(item);
    props.onExpandedChange(newKeys);
  } else {
    props.onExpandedChange(new Set([item]));
  }
};

/** Two buttons, previous and next, that walk through the sections of a `DisclosureGroup`. */
export function useDisclosureGroupNavigation(
  props: UseDisclosureGroupNavigationProps,
): UseDisclosureGroupNavigationReturn {
  const itemIds = props.itemIds ?? EMPTY_ITEM_IDS;

  return {
    /** The place of the open section now. */
    currentIndex: () => indexOf(itemIds, keysOf(props.expandedKeys)),
    /** Whether the open section is the first one now. */
    isPrevDisabled: () => indexOf(itemIds, keysOf(props.expandedKeys)) <= 0,
    /** Whether the last open section is the last one of all now. */
    isNextDisabled: () => lastIndexOf(itemIds, keysOf(props.expandedKeys)) >= itemIds.length - 1,
    /** Opens the section before the open one. */
    onPrevious: () => step(props, itemIds, -1),
    /** Opens the section after the open one. */
    onNext: () => step(props, itemIds, 1),
  };
}
