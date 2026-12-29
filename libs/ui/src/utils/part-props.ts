import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

/** The attributes of an HTML element, with a plain string as `class`. Each part says itself what its children are. */
export type ElementProps<Tag extends keyof JSX.IntrinsicElements> = Omit<JSX.IntrinsicElements[Tag], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The attributes of an HTML element for a part that takes any content. */
export type PartProps<Tag extends keyof JSX.IntrinsicElements> = ElementProps<Tag> & {
  /** What stands inside, in place of our own. */
  children?: Content;
};

/** What stands in a part: content, or a function that gets the state of the part. */
export type PartChildren<State> = Content | ((state: State) => Content);

/** A `style` that also takes CSS variables, which set the sizes and colors of a component. */
export type StyleProp = Record<string, string | number | undefined>;
