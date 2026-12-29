import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { TimelineVariants } from "../../../styles/src/components/timeline/index.ts";
import { timelineVariants } from "../../../styles/src/components/timeline/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = timelineVariants();

/** How an event went or where it stands, which picks the color of its marker. */
type TimelineStatus = "default" | "current" | "success" | "warning" | "danger" | "muted";
/** The side of the axis on which an event stands: before it or after it. */
type TimelineSide = "start" | "end";
/** Whether the content of an event starts level with its marker or is centered on it. */
type TimelineAlign = "start" | "center";

/** Props of the list of events and of the axis beside it. */
interface TimelineRootProps extends Omit<JSX.IntrinsicElements["ol"], "class">, TimelineVariants {
  /**
   * Written into the page as `data-item-align`, for styles of yours. To center one event on its marker use
   * `align` of the item.
   * @default "start"
   */
  itemAlign?: TimelineAlign;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** A list of events in the order they happened, along a line with a marker for each. */
const TimelineRoot = (props: TimelineRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "axis",
    "placement",
    "size",
    "density",
    "itemAlign",
  ]);
  return (
    <ol
      class={timelineVariants({
        axis: local.axis,
        placement: local.placement,
        size: local.size,
        density: local.density,
      }).base({ class: local.class })}
      data-slot="timeline"
      data-axis={local.axis ?? "start"}
      data-item-align={local.itemAlign ?? "start"}
      {...rest}
    >
      {local.children}
    </ol>
  );
};

/** What an event says about itself, for parts of yours inside of it. */
interface TimelineItemContextValue {
  /** How the event went, `undefined` when nothing is given. */
  readonly status?: TimelineStatus;
  /** How the content stands to the marker, `undefined` when nothing is given. */
  readonly align?: TimelineAlign;
  /** The side of the axis, `undefined` when the timeline decides. */
  readonly side?: TimelineSide;
}
/** Hands status, alignment and side of an event to the parts inside. */
const TimelineItemContext = createContext<TimelineItemContextValue>({});

/** Reads status, alignment and side of the event around a part of yours, for example to pick an icon. */
const useTimelineItem = (): TimelineItemContextValue => useContext(TimelineItemContext);

/** Props of one event on the line. */
interface TimelineItemProps extends Omit<JSX.IntrinsicElements["li"], "class"> {
  /**
   * How the event went, which colors its marker. `current` also tells screen readers that this is where
   * things stand.
   * @default "default"
   */
  status?: TimelineStatus;
  /** Whether the content starts level with the marker or is centered on it. @default "start" */
  align?: TimelineAlign;
  /**
   * The side on which the event stands when the axis is in the middle.
   * @default the `placement` of the timeline
   */
  side?: TimelineSide;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * One event: a marker on the line and what happened. The marker is a dot unless you give a `Timeline.Rail`.
 */
const TimelineItem = (props: TimelineItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "status", "align", "side"]);
  const ctx: TimelineItemContextValue = {
    get status() {
      return local.status;
    },
    get align() {
      return local.align;
    },
    get side() {
      return local.side;
    },
  };
  return (
    <Provider token={TimelineItemContext} value={ctx}>
      <li
        class={composeSlotClassName(SLOTS.item, local.class)}
        data-slot="timeline-item"
        data-status={local.status ?? "default"}
        data-align={local.align}
        data-side={local.side}
        aria-current={local.status === "current" ? "true" : undefined}
        {...rest}
      >
        <span aria-hidden="true" class="timeline__rail timeline__rail--default" data-slot="timeline-rail">
          <span class="timeline__marker timeline__marker--dot" data-slot="timeline-marker" />
          <span class={SLOTS.connector()} data-slot="timeline-connector" />
        </span>
        {local.children}
      </li>
    </Provider>
  );
};

/** Props of the piece of the line beside one event; marker and connector take the same. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/**
 * The piece of the line beside one event, for a marker or a connector of yours. Without a marker it has a
 * dot.
 */
const TimelineRail = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span class={composeSlotClassName(SLOTS.rail, local.class)} data-slot="timeline-rail" {...rest}>
      <span
        aria-hidden="true"
        class="timeline__marker timeline__marker--dot timeline__marker--default"
        data-slot="timeline-marker"
      />
      {local.children}
    </span>
  );
};

/** Props of the mark on the line. */
interface TimelineMarkerProps extends SpanProps {
  /** Colors this mark another way than the event does. @default the status of the event */
  status?: TimelineStatus;
}

/** The mark on the line: a round field with your icon or number, or a dot without children. */
const TimelineMarker = (props: TimelineMarkerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "status"]);
  const empty = local.children === undefined || local.children === null;
  return (
    <span
      class={composeSlotClassName(
        SLOTS.marker,
        empty ? `timeline__marker--dot${local.class ? " " + local.class : ""}` : local.class,
      )}
      data-slot="timeline-marker"
      data-status={local.status}
      aria-hidden={empty ? "true" : undefined}
      {...rest}
    >
      {local.children}
    </span>
  );
};

/** Props of the line from one mark to the next. */
interface TimelineConnectorProps extends SpanProps {
  /** Draws the line below the last event too, where it is left out otherwise. @default false */
  force?: boolean;
}

/** The line from this mark down to the next one. */
const TimelineConnector = (props: TimelineConnectorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "force"]);
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.connector, local.class)}
      data-slot="timeline-connector"
      data-force={local.force ? "" : undefined}
      {...rest}
    />
  );
};

/** Props of what stands beside the marker. */
interface TimelineContentProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** The side on which this content stands when the axis is in the middle. @default the side of the event */
  side?: TimelineSide;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** What happened: the title, the time and whatever else belongs to the event. */
const TimelineContent = (props: TimelineContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "side"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.content, local.class)}
      data-slot="timeline-content"
      data-side={local.side}
      {...rest}
    >
      {local.children}
    </div>
  );
};

export {
  TimelineRoot,
  TimelineItem,
  TimelineRail,
  TimelineMarker,
  TimelineConnector,
  TimelineContent,
  useTimelineItem,
};
export type {
  TimelineRootProps,
  TimelineItemProps,
  SpanProps as TimelineRailProps,
  TimelineMarkerProps,
  TimelineConnectorProps,
  TimelineContentProps,
  TimelineStatus,
  TimelineSide,
  TimelineAlign,
  TimelineItemContextValue,
};
