import { RelativeTimeRoot } from "./relative-time.tsx";
import type { RelativeTimeRootProps } from "./relative-time.tsx";

/** How long ago something was, "3 minutes ago", which stays true while the page is open. */
export const RelativeTime = Object.assign(RelativeTimeRoot, {
  Root: RelativeTimeRoot,
});

/** The props of the component by name, such as `RelativeTime["RootProps"]`. */
export type RelativeTime = {
  Props: RelativeTimeRootProps;
  RootProps: RelativeTimeRootProps;
};

export { RelativeTimeRoot } from "./relative-time.tsx";
export type { RelativeTimeRootProps, RelativeTimeRootProps as RelativeTimeProps } from "./relative-time.tsx";

export { relativeTimeVariants } from "../../../styles/src/components/relative-time/index.ts";

export type { RelativeTimeVariants } from "../../../styles/src/components/relative-time/index.ts";
