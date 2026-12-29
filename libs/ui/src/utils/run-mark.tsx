// How something that works stands, as one drawing: a ring that turns while it works, closes when it is over, and gets its sign: a tick, an
// exclamation mark or a line. Used by the parts for an agent at work (Terminal, DiffReview, Subagents, RunNotice).
// - Drawn and moved by CSS from `data-status` alone (`styles/components/run-mark.css`): no script, and the first picture is complete.
// - The ring and the signs are the shapes of three lucide icons; every line is one unit long, so CSS can draw it.
// - It says nothing by itself (`aria-hidden`): the words next to it do.
import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert, CircleCheck, CircleMinus } from "lucide";

import { splitLive } from "./live.tsx";

export type RunMarkStatus = "pending" | "running" | "waiting" | "done" | "failed" | "stopped";

const drawn = (node: IconNode): IconNode => node.map(([tag, attrs]) => [tag, { ...attrs, pathLength: 1 }] as const);
const [ring, ...tick] = drawn(CircleCheck as IconNode);
const RING: IconNode = [ring!];
const TICK: IconNode = tick;
const ALERT: IconNode = drawn(CircleAlert as IconNode).slice(1);
const LINE: IconNode = drawn(CircleMinus as IconNode).slice(1);

export interface RunMarkProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  status: RunMarkStatus;
  class?: string;
}

export const RunMark = (props: RunMarkProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "status"]);
  return (
    <span {...rest} aria-hidden="true" class={local.class ? `run-mark ${local.class}` : "run-mark"} data-status={local.status}>
      <Icon icon={RING} class="run-mark__track" />
      <Icon icon={RING} class="run-mark__ring" />
      <Icon icon={TICK} class="run-mark__tick" />
      <Icon icon={ALERT} class="run-mark__alert" />
      <Icon icon={LINE} class="run-mark__line" />
    </span>
  );
};
