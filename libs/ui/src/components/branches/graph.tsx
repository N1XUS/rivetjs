import type { BranchesCommit } from "@rivetjs/cdk/branches";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { branchesVariants } from "../../../styles/src/components/branches/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { BranchesCommitRow } from "./commit.tsx";
import { useGraph } from "./context.ts";
import { firstDot, firstLine, firstRing } from "./first-picture.ts";

const SLOTS = branchesVariants();

/** Props of the graph, which takes every attribute of a `div`. */
export interface BranchesGraphProps extends ElementProps<"div"> {
  /** One row. It has to be a `Branches.Commit`. @default (commit) => <Branches.Commit commit={commit()} /> */
  children?: (commit: () => BranchesCommit) => Content;
}

/** The lines and dots, and a row of words for every commit. */
export const BranchesGraph = (props: BranchesGraphProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown"]);
  const { attach, label, view } = useGraph("Branches.Graph");
  // Written once: afterwards the cdk draws in it.
  const first = untrack(view);
  const commits = [...first.commits.values()];
  const ring = firstRing(first);
  return (
    <div
      data-slot="branches-graph"
      {...rest}
      class={composeSlotClassName(SLOTS.graph, local.class)}
      data-branches-graph=""
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
    >
      <div
        class={SLOTS.sheet()}
        data-branches-sheet=""
        style={{ "--branches-indent": String(view().indent) }}
      >
        <svg
          aria-hidden="true"
          class={SLOTS.lines()}
          data-branches-lines=""
          preserveAspectRatio="xMinYMax meet"
          // The height is set here and not on the sheet: every row would inherit it, and it changes with every commit.
          style={{ "--branches-height": String(view().height) }}
          viewBox={`0 ${-view().height} ${view().indent} ${view().height}`}
        >
          <g>
            <For each={indexesOf(first.edges)} by={(i) => i}>
              {(i) => {
                const { path, color, visibility } = firstLine(first, first.edges[i()]!);
                return (
                  <path d={path} data-branches-edge="" style={{ "--branches-color": color, visibility }} />
                );
              }}
            </For>
          </g>
          <path data-branches-preview="" />
          <g>
            <For each={indexesOf(commits)} by={(i) => i}>
              {(i) => {
                const { x, y, radius, color, visibility, isHollow, isStopped } = firstDot(
                  first,
                  commits[i()]!,
                );
                return (
                  <circle
                    cx={x}
                    cy={y}
                    data-branches-dot=""
                    data-hollow={isHollow ? "" : undefined}
                    data-stopped={isStopped ? "" : undefined}
                    r={radius}
                    style={{ "--branches-color": color, visibility }}
                  />
                );
              }}
            </For>
          </g>
          <circle
            cx={ring.x}
            cy={ring.y}
            r="9"
            style={{ "--branches-color": ring.color, visibility: ring.visibility }}
          />
        </svg>
        <ol aria-label={label("graph")} class={SLOTS.rows()} data-branches-rows="">
          <For each={[...view().rows.keys()]} by={(id) => id}>
            {(id) => {
              let known = untrack(() => view().commits.get(id()))!;
              /** Reads the commit of this row, the last known one when it just left the list. */
              const commit = (): BranchesCommit => (known = view().commits.get(id()) ?? known);
              return local.children ? local.children(commit) : <BranchesCommitRow commit={commit()} />;
            }}
          </For>
        </ol>
      </div>
    </div>
  );
};

/** Counts from 0, once for every item: the drawing is matched by its place. */
const indexesOf = (items: readonly unknown[]): number[] => items.map((_, index) => index);
