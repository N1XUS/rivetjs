import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { FolderGit2, Undo2 } from "lucide";

import { branchesVariants } from "../../../styles/src/components/branches/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import { useGraph } from "./context.ts";
import type { ButtonProps } from "./types.ts";

const SLOTS = branchesVariants();

/** Props of the header, which takes every attribute of a `div`. */
export interface BranchesHeaderProps extends PartProps<"div"> {
  /** What stands in the header. @default Icon, Repository, Current, and Undo with `onUndo` */
  children?: Content;
}

/** Says which repository it is, and which branch somebody is on. */
export const BranchesHeader = (props: BranchesHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { hasUndo } = useGraph("Branches.Header");
  return (
    <div data-slot="branches-header" {...rest} class={composeSlotClassName(SLOTS.header, local.class)}>
      {local.children ?? (
        <>
          <BranchesIcon />
          <BranchesRepository />
          <BranchesCurrent />
          {hasUndo() ? <BranchesUndo /> : null}
        </>
      )}
    </div>
  );
};

/** The picture before the name of the repository. */
export const BranchesIcon = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span
      aria-hidden="true"
      data-slot="branches-icon"
      {...rest}
      class={composeSlotClassName(SLOTS.icon, local.class)}
    >
      {local.children ?? <Icon icon={FolderGit2} />}
    </span>
  );
};

/** Says which repository it is. @default `repository` of the root */
export const BranchesRepository = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { repository } = useGraph("Branches.Repository");
  return (
    <span
      data-slot="branches-repository"
      {...rest}
      class={composeSlotClassName(SLOTS.repository, local.class)}
    >
      {local.children ?? repository()}
    </span>
  );
};

/** Says "on photos"; the name changes with motion. */
export const BranchesCurrent = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { label, state } = useGraph("Branches.Current");
  return (
    <span data-slot="branches-current" {...rest} class={composeSlotClassName(SLOTS.current, local.class)}>
      {local.children ?? (
        <>
          <span>{`${label("on")} `}</span>
          <StatusLine class={SLOTS.word()} dir="ltr" words={state.current()} />
        </>
      )}
    </span>
  );
};

/** Asks the app to take the last step back. */
export const BranchesUndo = (props: ButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onPress"]);
  const { isDisabled, label, state } = useGraph("Branches.Undo");
  return (
    <ButtonRoot
      aria-label={label("undo")}
      data-slot="branches-undo"
      isIconOnly
      variant="ghost"
      {...rest}
      class={composeSlotClassName(SLOTS.undo, local.class)}
      isDisabled={isDisabled() || !state.canUndo() || !!local.isDisabled}
      onPress={(event) => {
        local.onPress?.(event);
        state.undo();
      }}
    >
      {local.children ?? <Icon icon={Undo2} />}
    </ButtonRoot>
  );
};
