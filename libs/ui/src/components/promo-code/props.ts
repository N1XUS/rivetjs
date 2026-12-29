import type { ButtonProps as CdkButtonProps } from "@rivetjs/cdk/button";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

/** The props of a cdk Button in the pill, without `inert`: that belongs to the state. */
export type ButtonProps = Omit<CdkButtonProps, "children" | "class" | "inert"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands inside, in place of our own. */
  children?: Content;
};
