import { StatusRoot } from "./status.tsx";
import type { StatusRootProps } from "./status.tsx";

/** A small coloured dot that says how something stands: online, unread, live. */
export const Status = Object.assign(StatusRoot, {
  Root: StatusRoot,
});

/** The props of the component by name, such as `Status["RootProps"]`. */
export type Status = {
  Props: StatusRootProps;
  RootProps: StatusRootProps;
};

export { StatusRoot } from "./status.tsx";
export type { StatusRootProps, StatusRootProps as StatusProps } from "./status.tsx";

export { statusVariants } from "../../../styles/src/components/status/index.ts";

export type { StatusVariants } from "../../../styles/src/components/status/index.ts";
