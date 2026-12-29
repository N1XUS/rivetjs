import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { contextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { AnimatedNumberRoot } from "../animated-number/animated-number.tsx";
import { DisclosureGroupRoot } from "../disclosure-group/disclosure-group.tsx";
import {
  DisclosureContent,
  DisclosureHeading,
  DisclosureIndicator,
  DisclosureRoot,
  DisclosureTrigger,
} from "../disclosure/disclosure.tsx";
import { FREE, useMeter } from "./context.ts";
import { ContextMeterItems } from "./items.tsx";
import type { DivProps } from "./types.ts";

const SLOTS = contextMeterVariants();

/** One row for every part; a part with `items` unfolds, one at a time. */
export const ContextMeterList = (props: Omit<DivProps, "children">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { meter } = useMeter("ContextMeter.List");
  return (
    <div data-slot="context-meter-list" {...rest} class={composeSlotClassName(SLOTS.list, local.class)}>
      <DisclosureGroupRoot>
        <For each={meter.parts().map(({ id }) => id)} by={(id) => id}>
          {(id, index) => <ContextMeterPart id={id()} tone={String(index() % 4)} />}
        </For>
        <ContextMeterPart id={FREE} tone={FREE} />
      </DisclosureGroupRoot>
    </div>
  );
};

/** Props of the row for one part. */
interface ContextMeterPartProps {
  /** Id of the part, or `FREE` for the room that is left. */
  id: string;
  /** Picks one of the four shades, or the one for free room. */
  tone: string;
}

/** The row of one part. It unfolds when there are items, and lights up its share of the bar. */
const ContextMeterPart = (props: ContextMeterPartProps): JSX.Element => {
  const { partOf, pointedPart } = useMeter("ContextMeter.Part");
  /** Tells the bar which part is pointed at, or that none is. */
  const point = (isOn: boolean) => pointedPart.set(isOn ? props.id : undefined);
  return (
    <div
      class={SLOTS.part()}
      data-slot="context-meter-part"
      onPointerEnter={(event: PointerEvent) => event.pointerType === "mouse" && point(true)}
      onPointerLeave={() => point(false)}
      onFocusIn={(event: FocusEvent) =>
        (event.target as HTMLElement).matches(":focus-visible") && point(true)
      }
      onFocusOut={() => point(false)}
    >
      {partOf(props.id)?.items ? (
        <DisclosureRoot id={props.id}>
          <DisclosureHeading>
            <DisclosureTrigger class={SLOTS.row()} data-tone={props.tone}>
              <PartCells id={props.id}>
                <DisclosureIndicator />
              </PartCells>
            </DisclosureTrigger>
          </DisclosureHeading>
          <DisclosureContent>
            <ContextMeterItems id={props.id} />
          </DisclosureContent>
        </DisclosureRoot>
      ) : (
        <div class={SLOTS.row()} data-tone={props.tone}>
          <PartCells id={props.id} />
        </div>
      )}
    </div>
  );
};

/** Props of the four cells in a row. */
interface PartCellsProps {
  /** Id of the part, or `FREE` for the room that is left. */
  id: string;
  /** Stands after the name: the arrow of a row that unfolds. */
  children?: Content;
}

/** The cells of a row: dot, name, tokens and share. */
const PartCells = (props: PartCellsProps): JSX.Element => {
  const { meter, partOf, label, tokensText, percentText } = useMeter("ContextMeter.Part");
  /** Names the part, or the room that is left. */
  const name = (): string => (props.id === FREE ? label("free") : (partOf(props.id)?.name ?? ""));
  /** Counts the tokens of the part, or those that are left. */
  const tokens = (): number => {
    if (props.id === FREE) return Math.max(0, meter.limit() - meter.used());
    const part = partOf(props.id);
    return part ? meter.tokensOf(part) : 0;
  };
  return (
    <>
      <span class={SLOTS.dot()} style={{ "--part-color": partOf(props.id)?.color }} />
      <span class={SLOTS.name()}>
        <span>{name()}</span>
        {props.children}
      </span>
      <AnimatedNumberRoot class={SLOTS.amount()} value={tokens()} formatText={tokensText} />
      <AnimatedNumberRoot
        class={SLOTS.share()}
        value={(tokens() / Math.max(1, meter.limit())) * 100}
        formatText={percentText}
      />
    </>
  );
};
