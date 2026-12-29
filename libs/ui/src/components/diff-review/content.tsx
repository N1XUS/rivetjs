import type {
  DiffActionsRow,
  DiffDecision,
  DiffFoldRow,
  DiffLineRow,
  DiffRow,
} from "@rivetjs/cdk/diff-review";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, For, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { UnfoldVertical } from "lucide";

import { diffReviewVariants } from "../../../styles/src/components/diff-review/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { moveRows } from "../../utils/list-motion.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { useReview } from "./context.ts";

const SLOTS = diffReviewVariants();

/** What a function child of `DiffReview.Content` gets for each line. */
export interface DiffReviewLineState {
  /** Gives the line as it is now. It looks different once its change has an answer. */
  line: () => DiffLineRow;
}

/** Props of the box with the lines, the folds and the buttons. */
export interface DiffReviewContentProps extends ElementProps<"div"> {
  /** Draws one line: `(state) => <DiffReview.Line line={state.line()}>…</DiffReview.Line>`. */
  children?: (state: DiffReviewLineState) => Content;
}

/** Shows the lines of the file. They move to their new places when a change gets its answer. */
export const DiffReviewContent = (props: DiffReviewContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { rows } = useReview("DiffReview.Content");
  const drawLine = local.children;
  const list = createRef<HTMLDivElement>();
  const move = moveRows('[data-slot="diff-review"]', () => true);
  /** Reads the keys of the rows, and lets the list note where they stand before they change. */
  const keys = (): string[] => {
    const next = [...rows().keys()];
    const element = untrack(list);
    if (element) untrack(() => move({ rows: element }));
    return next;
  };
  return (
    <div
      data-list-motion=""
      data-slot="diff-review-content"
      {...rest}
      ref={(element) => {
        bindRef(element, list as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.content, local.class)}
    >
      <For each={keys} by={(key: string) => key}>
        {(key: () => string) => {
          let last: DiffRow;
          // A row that just left is read once more before it goes.
          /** Reads the row as it is now, with the look it has after an answer. */
          const row = (): DiffRow => (last = rows().get(key()) ?? last);
          // A row never turns into another type.
          const { type } = untrack(row);
          /** Draws a line, a fold or the two buttons. */
          const draw = (): Content => {
            if (type === "fold") return <DiffReviewFold row={row() as DiffFoldRow} />;
            if (type === "actions") return <DiffReviewActions row={row() as DiffActionsRow} />;
            if (drawLine) return renderChildren(drawLine, { line: () => row() as DiffLineRow });
            return <DiffReviewLine line={row() as DiffLineRow} />;
          };
          return (
            <div class={SLOTS.row()} data-key={key()}>
              {draw()}
            </div>
          );
        }}
      </For>
    </div>
  );
};

/** Props of one line, for a line that you draw yourself. */
export interface DiffReviewLineProps extends PartProps<"div"> {
  /** The line from the function child of `Content`. */
  line: DiffLineRow;
  /** The text of the line drawn by you, such as the colors of a highlighter. @default the text */
  children?: Content;
}

/** Which text a line comes from, `undefined` when it stands in both. */
type Side = "new" | "old" | undefined;

const SIGNS = { new: "+", old: "−" };

/** Reads the side of a line from its key, which stays when the change gets its answer. */
function sideOf(line: DiffLineRow): Side {
  if (line.key.includes("-new-")) return "new";
  return line.key.includes("-old-") ? "old" : undefined;
}

/** One line of the file, with a sign at the start when it is new or goes. */
export const DiffReviewLine = (props: DiffReviewLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "line"]);
  const { label } = useReview("DiffReview.Line");
  const side = untrack(() => sideOf(local.line));
  return (
    <div
      data-slot="diff-review-line"
      {...rest}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-kind={local.line.kind}
      data-side={side}
    >
      <span aria-hidden="true" class={SLOTS.gutter()}>
        {side ? SIGNS[side] : ""}
      </span>
      {side && (
        <span class={SLOTS.spoken()}>
          {local.line.kind === "same" ? "" : `${label(side === "new" ? "added" : "removed")}: `}
        </span>
      )}
      <code class={SLOTS.code()} dir="ltr">
        {local.children ?? local.line.text}
      </code>
    </div>
  );
};

/** Props of the row with the two buttons. */
interface DiffReviewActionsProps {
  /** The row with the change that waits. */
  row: DiffActionsRow;
}

/** The two buttons of a change: undo it or keep it. */
const DiffReviewActions = (props: DiffReviewActionsProps): JSX.Element => {
  const { answer, label } = useReview("DiffReview.Content");
  /** Creates the press of a button that gives this answer. */
  const press =
    (decision: DiffDecision): NonNullable<ButtonRootProps["onPress"]> =>
    (event) =>
      answer(props.row.change, decision, event.target);
  return (
    <div
      aria-label={label("change")(props.row.change.after)}
      class={SLOTS.actions()}
      data-diff-actions=""
      data-slot="diff-review-actions"
      role="group"
    >
      <ButtonRoot class={SLOTS.action()} size="sm" variant="tertiary" onPress={press("undone")}>
        {label("undo")}
      </ButtonRoot>
      <ButtonRoot class={SLOTS.action()} size="sm" onPress={press("kept")}>
        {label("keep")}
      </ButtonRoot>
    </div>
  );
};

/** Props of a row that stands for folded lines. */
interface DiffReviewFoldProps {
  /** The row that says how many lines there are. */
  row: DiffFoldRow;
}

/** Unchanged lines in one row. A press shows them, unless a patch did not say them. */
const DiffReviewFold = (props: DiffReviewFoldProps): JSX.Element => {
  const { label, locale, open } = useReview("DiffReview.Content");
  /** Says how many lines there are, in the language of the page. */
  const words = (): string => {
    const { count } = props.row;
    return label("unchanged")(new Intl.NumberFormat(locale).format(count), count);
  };
  if (untrack(() => props.row.isUnknown))
    return (
      <div class={SLOTS.fold()} data-slot="diff-review-fold">
        {words()}
      </div>
    );
  return (
    <button
      type="button"
      class={SLOTS.fold()}
      data-slot="diff-review-fold"
      onClick={() => open(props.row.id)}
    >
      <Icon icon={UnfoldVertical} size={14} class={SLOTS.foldIcon()} />
      {words()}
    </button>
  );
};
