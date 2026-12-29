import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { PartProps } from "../../utils/part-props.ts";

/** The attributes of a button, without `type`: none of ours sends a form. */
export type ButtonProps = Omit<PartProps<"button">, "type">;

/** Props of the buttons that bring their own icon. */
export interface SwipeReplyButtonProps extends ButtonProps {
  /** An icon or a word of yours. @default our icon */
  children?: Content;
}
