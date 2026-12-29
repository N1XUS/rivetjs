// Ported from HeroUI v3.2.6 packages/react/src/components/error-message/error-message.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Text } from "@rivetjs/cdk/text";
import type { TextProps } from "@rivetjs/cdk/text";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ErrorMessageVariants } from "../../../styles/src/components/error-message/index.ts";
import { errorMessageVariants } from "../../../styles/src/components/error-message/index.ts";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

/** Props of the line that says what went wrong, those of a cdk `Text`. */
interface ErrorMessageRootProps extends TextProps, ErrorMessageVariants {}

/**
 * A line that says what went wrong. It is seen for as long as the app draws it, while `FieldError` comes and
 * goes with the check of its field.
 */
const ErrorMessageRoot = (props: ErrorMessageRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The class of the message, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) => errorMessageVariants({ class: local.class });
  const cls = hasLiveProp(local, ["class"]) ? (values: unknown) => renderClass(classOf(), values) : classOf();

  return (
    <Text class={cls as string} data-slot="error-message" slot="errorMessage" {...rest}>
      {local.children}
    </Text>
  );
};

export { ErrorMessageRoot };

export type { ErrorMessageRootProps };
