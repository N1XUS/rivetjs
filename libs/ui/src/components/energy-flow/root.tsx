import { energyAt, energyDay, energyFlows, energyLayout } from "@rivetjs/cdk/energy-flow";
import type { EnergyFlowView } from "@rivetjs/cdk/energy-flow";
import { useLocale } from "@rivetjs/cdk/i18n";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { createBehavior } from "./behavior.ts";
import { EnergyFlowContext } from "./context.ts";
import type { EnergyFlowContextValue, EnergyFlowState } from "./context.ts";
import { EnergyFlowDay, EnergyFlowHours } from "./day.tsx";
import { EnergyFlowHead } from "./head.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { EnergyLabel } from "./labels.ts";
import { EnergyFlowPicture } from "./picture.tsx";
import { createRange } from "./range.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { EnergyFlowRootProps } from "./root-props.ts";
import { amountsOf, createWords } from "./words.ts";

const SLOTS = energyFlowVariants();

/** Where the power of a home goes, at any moment of a day: streams as wide as the power in them. */
export const EnergyFlowRoot = (props: EnergyFlowRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  /** One of the words: from the app, or ours. */
  const label: EnergyLabel = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];
  /** The language of numbers and times. */
  const locale = (): string => local.locale ?? near;
  const { from, hours, longest, range, to, zone } = createRange(local, locale);
  const words = createWords(local, { label, locale, zone });

  /** What the cdk painted last. */
  const painted = signal<EnergyFlowView | undefined>(undefined);
  const view = computed((): EnergyFlowView => {
    const last = painted();
    if (last) return last;
    const at = local.at ?? local.now;
    const moment = energyAt(local.moments, at);
    const flows = energyFlows(moment);
    return { at, isNow: at === local.now, moment, flows, words: words(moment, flows, at) };
  });

  const { attach, destroy, update } = createBehavior(local, {
    root,
    range,
    words,
    wording: () => [locale(), zone(), local.labels],
    onView: (now) => painted.set(now),
  });
  clientEffect(() => update(), { when: "interaction" });
  onCleanup(destroy);

  /** Runs to a moment, `null` is now. */
  const look = (at: number | null): void => attach()?.look(at);
  const flow: EnergyFlowState = {
    at: () => view().at,
    isNow: () => view().isNow,
    moment: () => view().moment,
    flows: () => view().flows,
    time: () => view().words.time,
    text: () => view().words.text,
    goNow: () => look(null),
    look,
  };
  const context: EnergyFlowContextValue = {
    flow,
    view,
    label,
    layout: computed(() => energyLayout(local.moments, local.isOffGrid)),
    amountOf: (place) => amountsOf(view().moment, view().flows)[place],
    range,
    day: computed(() => energyDay(local.moments, from(), to())),
    hours,
    longest,
    attach,
  };
  /** Our parts, or those of the app. Called inside the Provider. */
  const content = (): Content =>
    local.children === undefined ? (
      <>
        <EnergyFlowPicture />
        <EnergyFlowHead />
        <EnergyFlowDay />
        <EnergyFlowHours />
      </>
    ) : (
      renderChildren(local.children, flow)
    );

  return (
    <div
      data-slot="energy-flow"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-away={untrack(() => (view().isNow ? undefined : ""))}
      data-energy-flow=""
    >
      <Provider token={EnergyFlowContext} value={context}>
        {content()}
      </Provider>
    </div>
  );
};
