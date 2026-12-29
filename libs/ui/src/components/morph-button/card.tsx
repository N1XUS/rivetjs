import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { useButtonAround } from "./context.ts";

const SLOTS = morphButtonVariants();

/** What an app passes to `MorphButton.Item`, all of it for the element. */
export interface MorphButtonItemProps extends PartProps<"div"> {}

/** A part of the card that arrives on its own, one after the other. Without any the children of the card do. */
export const MorphButtonItem = (props: MorphButtonItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      data-slot="morph-button-item"
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      data-morph-item=""
    >
      {local.children}
    </div>
  );
};

/** What an app passes to `MorphButton.Close`, the same as to a Button. */
export interface MorphButtonCloseProps extends ButtonRootProps {}

/** A Button in the card that brings the first button back. */
export const MorphButtonClose = (props: MorphButtonCloseProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["onPress"]);
  const button = useButtonAround("MorphButton.Close");
  return (
    <ButtonRoot
      variant="tertiary"
      {...rest}
      onPress={(event) => {
        local.onPress?.(event);
        button.close();
      }}
    />
  );
};
