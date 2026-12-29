import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { KpiVariants } from "../../../styles/src/components/kpi/index.ts";
import { kpiVariants } from "../../../styles/src/components/kpi/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { rolledText } from "../../utils/rolled-text.ts";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { TrendChipRoot } from "../trend-chip/trend-chip.tsx";
import type { TrendChipProps } from "../trend-chip/trend-chip.tsx";

const SLOTS = kpiVariants();

/** Props of a plain part: the attributes of a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props of the card with one figure and how it does. */
interface KpiRootProps extends DivProps, KpiVariants {
  /**
   * Set while new figures load: the old ones stay, and turn pale if it takes longer than a moment.
   * @default false
   */
  isPending?: boolean;
}

/** A card with one important figure, how it changed and, if you like, a small chart of it. */
const KpiRoot = (props: KpiRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isPending", "variant"]);
  return (
    <div
      class={kpiVariants({ variant: local.variant }).base({ class: local.class })}
      data-slot="kpi"
      data-pending={local.isPending ? "true" : undefined}
      aria-busy={local.isPending ? "true" : undefined}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Makes a plain part: a `div` with the class of its slot and your attributes. */
const part =
  (slot: "header" | "body" | "chart" | "description" | "footer" | "content" | "actions", dataSlot: string) =>
  (props: DivProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };

/** The row at the top: title on one side, icon on the other. */
const KpiHeader = part("header", "kpi-header");
/** Holds the figure and what stands beside it, on one line of text. */
const KpiBody = part("body", "kpi-body");
/** The place for a small chart, which reaches to the edges of the card. */
const KpiChart = part("chart", "kpi-chart");
/** The quiet text below the figure, such as "vs last month". */
const KpiDescription = part("description", "kpi-description");
/** The row at the bottom for a link or a note. */
const KpiFooter = part("footer", "kpi-footer");
/** Holds the figure and its trend side by side, centered on each other. */
const KpiContent = part("content", "kpi-content");
/** The corner at the top end of the card for a button or a menu of yours. */
const KpiActions = part("actions", "kpi-actions");

/** How the figure is doing: well, so that it needs a look, or badly. */
type KpiStatus = "success" | "warning" | "danger";

/** Props of the small field with an icon in the header. */
interface KpiIconProps extends DivProps {
  /** Colors the field by how the figure is doing. Without it the field is neutral. */
  status?: KpiStatus;
}

/** The small rounded field with an icon of yours in the header. */
const KpiIcon = (props: KpiIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "status"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.icon, local.class)}
      data-slot="kpi-icon"
      data-status={local.status}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of the bar that shows how far a goal is reached. */
interface KpiProgressProps extends DivProps {
  /** How far the goal is reached, from 0 to 100. Anything beyond is cut off. */
  value: number;
  /** Colors the bar by how the figure is doing. @default "success" */
  status?: KpiStatus;
  /** What the bar measures, for screen readers. @default "Progress" */
  "aria-label"?: string;
}

/** A thin bar that shows how far a goal is reached. */
const KpiProgress = (props: KpiProgressProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "value", "status", "aria-label"]);
  /** The value, kept between 0 and 100. */
  const value = () => Math.max(0, Math.min(100, local.value));
  return (
    <div
      class={composeSlotClassName(SLOTS.progress, local.class)}
      data-slot="kpi-progress"
      data-status={local.status ?? "success"}
      role="progressbar"
      aria-label={local["aria-label"] ?? "Progress"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value()}
      style={{ "--kpi-progress": `${value()}%` }}
      {...rest}
    >
      <div class={SLOTS.progressBar()} />
    </div>
  );
};

/** A line across the card from edge to edge, between two of its parts. */
const KpiSeparator = (
  props: Omit<JSX.IntrinsicElements["hr"], "class"> & {
    /** Added to our classes, and wins over them. */
    class?: string;
  },
): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <hr class={composeSlotClassName(SLOTS.separator, local.class)} data-slot="kpi-separator" {...rest} />
  );
};

/** Props of the title, which is drawn as an `h3`. */
type HeadingProps = Omit<JSX.IntrinsicElements["h3"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** What the figure counts, such as "Revenue", in one line that is cut off when it is too long. */
const KpiTitle = (props: HeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <h3 class={composeSlotClassName(SLOTS.title, local.class)} data-slot="kpi-title" {...rest}>
      {local.children}
    </h3>
  );
};

/** Props of the large figure and how it is written. */
interface KpiValueProps extends Omit<JSX.IntrinsicElements["span"], "class"> {
  /** The number to write, as a value, a live prop or an accessor. Without it the children stand here. */
  value?: number | (() => number);
  /**
   * How the number is written, such as a currency, a percentage or a short form: the options of
   * `Intl.NumberFormat`.
   */
  formatOptions?: Intl.NumberFormatOptions;
  /** The language and region that decide how the number is written. @default "en-US" */
  locale?: string;
  /** Digits roll to a new value. Read once at mount. @default true */
  isAnimated?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The large figure of the card. Its digits roll when the number changes. */
const KpiValue = (props: KpiValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "value",
    "formatOptions",
    "locale",
    "isAnimated",
    "ref",
  ]);
  const digits = rolledText({ isStill: local.isAnimated === false });
  /** The text of the figure. The formatters are kept, so a change costs one `format` call only. */
  const shown = (): Content => {
    const value = typeof local.value === "function" ? local.value() : local.value;
    if (value === undefined) return digits.show(local.children);
    return digits.show(
      cachedIntl(Intl.NumberFormat, local.locale ?? "en-US", local.formatOptions).format(value),
      value,
    );
  };
  return (
    <span
      class={composeSlotClassName(SLOTS.value, local.class)}
      data-slot="kpi-value"
      {...rest}
      ref={(element) => (digits.on(element), bindRef(element, local.ref as never))}
    >
      {shown()}
    </span>
  );
};

/** How much the figure went up or down, as a small `TrendChip`. It follows after the digits. */
const KpiTrend = (props: TrendChipProps): JSX.Element => (
  <TrendChipRoot data-slot="kpi-trend" size="sm" {...props} />
);

export {
  KpiRoot,
  KpiHeader,
  KpiTitle,
  KpiIcon,
  KpiBody,
  KpiContent,
  KpiValue,
  KpiTrend,
  KpiProgress,
  KpiDescription,
  KpiChart,
  KpiActions,
  KpiSeparator,
  KpiFooter,
};
export type {
  KpiRootProps,
  KpiValueProps,
  KpiIconProps,
  KpiProgressProps,
  KpiStatus,
  DivProps as KpiPartProps,
  HeadingProps as KpiTitleProps,
};
