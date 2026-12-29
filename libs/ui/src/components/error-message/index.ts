// Ported from HeroUI v3.2.6 packages/react/src/components/error-message/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ErrorMessageRoot } from "./error-message.tsx";
import type { ErrorMessageRootProps } from "./error-message.tsx";

/** A line that says what went wrong, shown by the app itself. */
export const ErrorMessage = Object.assign(ErrorMessageRoot, {
  Root: ErrorMessageRoot,
});

/** The props of the message by name, as `ErrorMessage["Props"]`. */
export type ErrorMessage = {
  Props: ErrorMessageRootProps;
  RootProps: ErrorMessageRootProps;
};

export { ErrorMessageRoot };

export type { ErrorMessageRootProps, ErrorMessageRootProps as ErrorMessageProps } from "./error-message.tsx";

export { errorMessageVariants } from "../../../styles/src/components/error-message/index.ts";

export type { ErrorMessageVariants } from "../../../styles/src/components/error-message/index.ts";
