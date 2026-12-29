import type { JSX } from "@rivetjs/runtime/jsx-runtime";

/** The attributes of a `div`, without the children: each part says what it takes. */
export type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The attributes of a `button`, without the children: each part says what it takes. */
export type ButtonProps = Omit<JSX.IntrinsicElements["button"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};
