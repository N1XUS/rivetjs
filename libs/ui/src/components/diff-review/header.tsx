import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { FileCode } from "lucide";

import { diffReviewVariants } from "../../../styles/src/components/diff-review/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { RunMark } from "../../utils/run-mark.tsx";
import type { RunMarkStatus } from "../../utils/run-mark.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { useReview } from "./context.ts";

const SLOTS = diffReviewVariants();

/** The head of the review. Without children it shows mark, name of the file and count. */
export const DiffReviewHeader = (props: PartProps<"div">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div data-slot="diff-review-header" {...rest} class={composeSlotClassName(SLOTS.header, local.class)}>
      {local.children ?? (
        <>
          <DiffReviewMark />
          <DiffReviewFile />
          <DiffReviewCount />
        </>
      )}
    </div>
  );
};

/** Props of the picture at the start of the head. */
export interface DiffReviewMarkProps {
  /** A picture of yours for as long as changes wait. @default a file with code */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The picture of a file, then a tick, or a line when nothing was kept. */
export const DiffReviewMark = (props: DiffReviewMarkProps): JSX.Element => {
  const { state } = useReview("DiffReview.Mark");
  /** Says which sign the mark shows for the answers so far. */
  const status = (): RunMarkStatus => {
    if (state.left() || !state.total()) return "pending";
    return state.kept() ? "done" : "stopped";
  };
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.mark, props.class)}
      data-slot="diff-review-mark"
    >
      <span class={SLOTS.fileIcon()}>{props.children ?? <Icon icon={FileCode} size={18} />}</span>
      <RunMark class={SLOTS.end()} status={status()} />
    </span>
  );
};

/** The name of the file, or what you write in its place. */
export const DiffReviewFile = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { file } = useReview("DiffReview.File");
  return (
    <span data-slot="diff-review-file" {...rest} class={composeSlotClassName(SLOTS.file, local.class)}>
      {local.children ?? file()}
    </span>
  );
};

/** "2 to check", then "Both kept". Screen readers say it when it changes. */
export const DiffReviewCount = (props: ElementProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { state, label } = useReview("DiffReview.Count");
  /** Says how many changes wait, or how it went. */
  const words = (): string => {
    const total = state.total();
    if (!total) return label("empty");
    return state.left() ? label("left")(state.left()) : label("settled")(state.kept(), total);
  };
  return (
    <span
      data-slot="diff-review-count"
      {...rest}
      class={composeSlotClassName(SLOTS.count, local.class)}
      role="status"
    >
      <StatusLine words={words()} />
    </span>
  );
};
