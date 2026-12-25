// Rivet addition (NOT a HeroUI port: HeroUI v3.2.6 has no KPI). Feature set scoped from public docs of commercial UI kits
// (a metric card: title, icon, formatted value, trend, description, chart slot, footer); independent implementation,
// Rivet-authored styles on HeroUI tokens.
// - `Kpi.Value` formats `value` with `Intl.NumberFormat(locale, formatOptions)` (value, accessor or live prop: the text
//   follows) or shows its children; `Kpi.Trend` is the ui TrendChip.
// - UI-PORT S7: `.Content` (value + trend side by side), `.Progress` (`value` 0…100, `status`), `.Actions` (a corner slot
//   for your own Button / Dropdown), `.Separator` (edge to edge), `.Icon` `status` (success / warning / danger tint).
// - Motion (docs/design/specs/2026-12-24-numbers-design.md): the digits roll first, then the chip follows. `isPending`: the old figures stay
//   and turn pale if the new ones take longer than a moment.
// - Pure markup: no state, no script while nothing changes. The root provides `SurfaceContext` so nested ui parts pick the surface.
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

/** One slots object per variant (parts only read the variant-independent element classes). */
const SLOTS = kpiVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class"> & { class?: string };

interface KpiRootProps extends DivProps, KpiVariants {
  /** New figures are on their way: the old ones stay and turn pale. */
  isPending?: boolean;
}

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

const KpiHeader = part("header", "kpi-header");
const KpiBody = part("body", "kpi-body");
const KpiChart = part("chart", "kpi-chart");
const KpiDescription = part("description", "kpi-description");
const KpiFooter = part("footer", "kpi-footer");
const KpiContent = part("content", "kpi-content");
const KpiActions = part("actions", "kpi-actions");

type KpiStatus = "success" | "warning" | "danger";

interface KpiIconProps extends DivProps {
  /** Tints the icon background. */
  status?: KpiStatus;
}

const KpiIcon = (props: KpiIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "status"]);
  return (
    <div class={composeSlotClassName(SLOTS.icon, local.class)} data-slot="kpi-icon" data-status={local.status} {...rest}>
      {local.children}
    </div>
  );
};

interface KpiProgressProps extends DivProps {
  /** 0…100. */
  value: number;
  /** Bar colour. @default "success" */
  status?: KpiStatus;
  /** Accessible name. @default "Progress" */
  "aria-label"?: string;
}

const KpiProgress = (props: KpiProgressProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "value", "status", "aria-label"]);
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

const KpiSeparator = (props: Omit<JSX.IntrinsicElements["hr"], "class"> & { class?: string }): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <hr class={composeSlotClassName(SLOTS.separator, local.class)} data-slot="kpi-separator" {...rest} />;
};

type HeadingProps = Omit<JSX.IntrinsicElements["h3"], "class"> & { class?: string };

const KpiTitle = (props: HeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <h3 class={composeSlotClassName(SLOTS.title, local.class)} data-slot="kpi-title" {...rest}>
      {local.children}
    </h3>
  );
};

interface KpiValueProps extends Omit<JSX.IntrinsicElements["span"], "class"> {
  /** Number to format (value, accessor or live prop). Without it the children render. */
  value?: number | (() => number);
  /** `Intl.NumberFormat` options (currency, percent, compact …). */
  formatOptions?: Intl.NumberFormatOptions;
  /** @default "en-US" */
  locale?: string;
  /**
   * Digits roll to a new value. Read once at mount.
   * @default true
   */
  isAnimated?: boolean;
  class?: string;
}

const KpiValue = (props: KpiValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "value", "formatOptions", "locale", "isAnimated", "ref"]);
  const digits = rolledText({ isStill: local.isAnimated === false });
  // Formatters are cached per locale + options (`cachedIntl`), so a binding run costs a `format` call only.
  const shown = (): Content => {
    const value = typeof local.value === "function" ? local.value() : local.value;
    if (value === undefined) return digits.show(local.children);
    return digits.show(cachedIntl(Intl.NumberFormat, local.locale ?? "en-US", local.formatOptions).format(value), value);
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

const KpiTrend = (props: TrendChipProps): JSX.Element => <TrendChipRoot data-slot="kpi-trend" size="sm" {...props} />;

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
export type { KpiRootProps, KpiValueProps, KpiIconProps, KpiProgressProps, KpiStatus, DivProps as KpiPartProps, HeadingProps as KpiTitleProps };
