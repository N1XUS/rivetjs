import { changesOf, diffLines, diffRows, reviewKey } from "@rivetjs/cdk/diff-review";
import type { DiffDecisions, DiffPart } from "@rivetjs/cdk/diff-review";
import { useLocale } from "@rivetjs/cdk/i18n";
import { computed, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { diffReviewVariants } from "../../../styles/src/components/diff-review/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { createAnswers, readDecisions } from "./answers.ts";
import type { AnswerProps } from "./answers.ts";
import { createBarFocus } from "./bars.ts";
import { DiffReviewContent } from "./content.tsx";
import { DiffReviewContext } from "./context.ts";
import type { DiffReviewContextValue } from "./context.ts";
import { DiffReviewHeader } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { DiffReviewLabels } from "./labels.ts";

const SLOTS = diffReviewVariants();
const NO_DECISIONS: DiffDecisions = {};

/** What an app passes to `DiffReview`: two texts or the parts of a patch, and the answers if it holds them. */
export interface DiffReviewRootProps extends PartProps<"div">, AnswerProps {
  /** Name of the file, shown in the head and said by screen readers. */
  file?: string;
  /** The text as it was before the changes. */
  before?: string;
  /** The text with all changes in it. */
  after?: string;
  /** Instead of the two texts: the parts of a patch, from `readPatch` of `@rivetjs/cdk/diff-review`. */
  parts?: readonly DiffPart[];
  /** Unchanged lines shown around a change; the others are folded. @default 3 */
  context?: number;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<DiffReviewLabels>;
  /** The parts of the review, with anything of yours. @default DiffReview.Header and DiffReview.Content */
  children?: Content;
}

/** Shows what has changed in a file, with an answer for each change: keep it or undo it. It writes nothing itself. */
export const DiffReviewRoot = (props: DiffReviewRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "after",
    "before",
    "children",
    "class",
    "context",
    "decisions",
    "defaultDecisions",
    "file",
    "labels",
    "onDecide",
    "onDecisionsChange",
    "onKeyDown",
    "parts",
    "ref",
  ]);
  const { locale } = useLocale();
  const root = createRef<HTMLDivElement>();
  const own = signal<DiffDecisions>(untrack(() => local.defaultDecisions ?? NO_DECISIONS));
  const opened = signal<readonly string[]>([]);
  const parts = computed(
    (): readonly DiffPart[] => local.parts ?? diffLines(local.before ?? "", local.after ?? ""),
  );
  const changes = computed(() => changesOf(parts()));
  const rows = computed(() => {
    const options = { context: local.context, opened: opened() };
    return new Map(diffRows(parts(), readDecisions(local, own), options).map((row) => [row.key, row]));
  });
  const answers = createAnswers({ props: local, own, parts, changes });
  const focus = createBarFocus(root);

  /** Moves between the changes with the arrows and takes the last answer back with Ctrl+Z. */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (!appFirst(local.onKeyDown, event)) return;
    const target = event.target as HTMLElement;
    const key = reviewKey(event);
    if (!key || target.closest("input, textarea, [contenteditable]")) return;
    if (key === "takeBack") {
      if (!answers.canTakeBack()) return;
      event.preventDefault();
      answers.takeBack();
    } else if (focus.step(target, key === "next" ? 1 : -1)) event.preventDefault();
  };
  const context: DiffReviewContextValue = {
    state: answers,
    file: () => local.file,
    rows,
    open: (id) => opened.update((ids) => [...ids, id]),
    answer(change, decision, button) {
      // First the focus: the buttons go with the answer.
      focus.leave(button);
      answers.decide(change.id, decision);
    },
    label: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
    locale,
  };
  /** Draws your parts or ours. Called inside the provider, where the parts can read the context. */
  const card = (): Content =>
    local.children ?? (
      <>
        <DiffReviewHeader />
        <DiffReviewContent />
      </>
    );
  return (
    <div
      aria-label={local.file}
      data-slot="diff-review"
      role="group"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-settled={answers.left() === 0 ? "true" : undefined}
      onKeyDown={onKeyDown}
      tabIndex={-1}
    >
      <Provider token={DiffReviewContext} value={context}>
        {card()}
      </Provider>
    </div>
  );
};
