import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

/** The attributes of a `div`, with `class` and `children` the way our parts take them. */
export type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands inside, in place of our own. */
  children?: Content;
};

/** The attributes of a `span`. Not every one takes children: some are written by the range. */
export type SpanProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};
