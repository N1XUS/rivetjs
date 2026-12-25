// What a field with a list inside (Select, ComboBox, Autocomplete) tells that list about its motion.
import { createContext } from "@rivetjs/reactivity";

import { hasLiveProp } from "./live.tsx";

export interface ListMotionContext {
  /** `isAnimated` of the field. */
  isAnimated?: boolean | undefined;
  /** What is typed filters the list, so its options come and go also when they are written by hand. */
  isFiltered?: boolean | undefined;
}

export const ListMotionContext = createContext<ListMotionContext>({});

/** The context of a field, live when its `isAnimated` is. */
export function motionOf(props: { isAnimated?: boolean | undefined }, isFiltered = true): ListMotionContext {
  if (!hasLiveProp(props, ["isAnimated"])) return { isAnimated: props.isAnimated, isFiltered };
  return {
    isFiltered,
    get isAnimated() {
      return props.isAnimated;
    },
  };
}
