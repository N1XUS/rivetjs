import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { branchesVariants } from "../../../styles/src/components/branches/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { useGraph } from "./context.ts";
import type { ButtonProps } from "./types.ts";

const SLOTS = branchesVariants();

/** Props of the footer, which takes every attribute of a `div`. */
export interface BranchesFooterProps extends PartProps<"div"> {
  /** What stands in the footer. @default Status and Buttons */
  children?: Content;
}

/** Says how the current branch stands, beside what can be done with it. */
export const BranchesFooter = (props: BranchesFooterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div data-slot="branches-footer" {...rest} class={composeSlotClassName(SLOTS.footer, local.class)}>
      {local.children ?? (
        <>
          <BranchesStatus />
          <BranchesButtons />
        </>
      )}
    </div>
  );
};

/** How the current branch stands to the main one. Spoken when it changes. */
export const BranchesStatus = (props: ElementProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { state } = useGraph("Branches.Status");
  return (
    <div
      dir="auto"
      data-slot="branches-status"
      {...rest}
      class={composeSlotClassName(SLOTS.status, local.class)}
      data-stopped={state.stopped() ? "" : undefined}
      role="status"
    >
      <StatusLine words={state.status()} />
    </div>
  );
};

/** Holds the two buttons, whose words follow the current branch. */
export const BranchesButtons = (props: PartProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div data-slot="branches-buttons" {...rest} class={composeSlotClassName(SLOTS.buttons, local.class)}>
      {local.children ?? (
        <>
          <BranchesSideButton />
          <BranchesMainButton />
        </>
      )}
    </div>
  );
};

/** Props of a button in the footer. Its words follow the state, so it takes no children. */
export type BranchesButtonProps = Omit<ButtonProps, "children">;

/** "New branch" on the main branch, "Catch up" on another one, "Cancel" while a merge waits. */
export const BranchesSideButton = (props: BranchesButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isDisabled", "onPress"]);
  const { side } = useGraph("Branches.SideButton").buttons;
  return (
    <ButtonRoot
      data-slot="branches-side-button"
      variant="tertiary"
      {...rest}
      class={composeSlotClassName(SLOTS.button, local.class)}
      isDisabled={side().isDisabled || !!local.isDisabled}
      onPress={(event) => {
        local.onPress?.(event);
        untrack(side).run();
      }}
    >
      <TextSwapRoot animation="status">{side().words}</TextSwapRoot>
    </ButtonRoot>
  );
};

/** "Commit" on the main branch, "Merge into main" on another one, "Resolve" while a merge waits. */
export const BranchesMainButton = (props: BranchesButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isDisabled", "onPress"]);
  const { main } = useGraph("Branches.MainButton").buttons;
  return (
    <ButtonRoot
      data-slot="branches-main-button"
      {...rest}
      class={composeSlotClassName(SLOTS.button, local.class)}
      isDisabled={main().isDisabled || !!local.isDisabled}
      onPress={(event) => {
        local.onPress?.(event);
        untrack(main).run();
      }}
    >
      <TextSwapRoot animation="status">{main().words}</TextSwapRoot>
    </ButtonRoot>
  );
};
