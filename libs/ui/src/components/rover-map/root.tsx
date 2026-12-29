import { homeMapShape } from "@rivetjs/cdk/home-plan";
import { useLocale } from "@rivetjs/cdk/i18n";
import { bindRef, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { homeMapColors } from "../home-plan/home-map.tsx";
import { RoverMapActions } from "./buttons.tsx";
import { RoverMapContext } from "./context.ts";
import type { RoverMapContextValue } from "./context.ts";
import { createFleet } from "./fleet.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { RoverLabel } from "./labels.ts";
import { RoverMapLine } from "./line.tsx";
import { RoverMapMap } from "./map.tsx";
import { createOrders } from "./orders.ts";
import { RoverMapRobots } from "./robots.tsx";
import { OWN_PROPS } from "./root-props.ts";
import type { RoverMapRootProps } from "./root-props.ts";
import { createSentence } from "./sentence.ts";

const SLOTS = roverMapVariants();

/** Robots that clean a home or mow its garden, on one map. What they do comes from the app. */
export const RoverMapRoot = (props: RoverMapRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  /** One of the words: from the app, or ours. */
  const label: RoverLabel = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];
  const fleet = createFleet(local);
  const orders = createOrders(local, fleet, root);
  const { isUnanswered } = orders;
  const { places, robot, state } = fleet;
  /** The language of numbers in the sentence. */
  const locale = (): string => local.locale ?? near;
  const sentence = createSentence(local, { robot, isUnanswered, label, locale });
  /** Whether the sentence is bad news. */
  const isBad = (): boolean => isUnanswered() || state() === "caught";

  const context: RoverMapContextValue = {
    map: {
      ...orders,
      ...fleet.shown,
      sentence,
    },
    label,
    plan: () => local.plan,
    colors: () => local.colors,
    place: fleet.place,
    places,
    aspect: () => homeMapShape(local.plan, places().length ? places() : ["home"]),
    state,
    isFree: fleet.isFree,
    canPick: fleet.canPick,
    parts: fleet.parts,
    isBad,
  };
  /** What a screen reader hears by itself: only what nobody waits for. */
  const said = (): JSX.Element => (
    <span class={SLOTS.live()} role="status">
      {isBad() || state() === "done" ? sentence() : ""}
    </span>
  );
  /** Our parts, or those of the app. Called inside the Provider. */
  const content = (): Content =>
    local.children === undefined ? (
      <>
        {local.robots.length > 1 ? <RoverMapRobots /> : null}
        <RoverMapMap />
        <RoverMapLine />
        {said()}
        <RoverMapActions />
      </>
    ) : (
      <>
        {renderChildren(local.children, context.map)}
        {said()}
      </>
    );

  return (
    <div
      role="group"
      data-slot="rover-map"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-state={state()}
      style={{ ...homeMapColors(local.colors), ...styleOf(local.style) }}
    >
      <Provider token={RoverMapContext} value={context}>
        {content()}
      </Provider>
    </div>
  );
};
