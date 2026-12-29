import type { Content } from "@rivetjs/runtime/jsx-runtime";

/** The state for a function child, together with what we would draw. */
export type WithDefault<State> = State & {
  /** Draws our own content, so that an app can add to it. */
  defaultChildren: () => Content;
};
