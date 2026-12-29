import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { contextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { FREE, useMeter } from "./context.ts";
import type { ContextPart, DivProps } from "./types.ts";

const SLOTS = contextMeterVariants();
/** A hair between two parts, in percent of the bar. */
const GAP = 0.9;

/** One bar of all parts, with a mark where the cleanup starts. The list says the same in words. */
export const ContextMeterBar = (props: Omit<DivProps, "children">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { meter, partOf, markAt, pointedPart } = useMeter("ContextMeter.Bar");

  /** Works out how much of the bar a part takes, in percent. */
  const shareOf = (part: ContextPart | undefined): number =>
    part ? (meter.tokensOf(part) / Math.max(meter.limit(), meter.used(), 1)) * 100 : 0;
  /** Adds up the shares before a part: that is where it starts. */
  const startOf = (id: string): number => {
    let start = 0;
    for (const part of meter.parts()) {
      if (part.id === id) break;
      start += shareOf(part);
    }
    return start;
  };
  /** Leaves the gap to the next part out of a share. */
  const withoutGap = (share: number): number => Math.max(0, share - (share ? GAP : 0));
  /** Dims a part while the row of another one is pointed at. */
  const isDim = (id: string) => (pointedPart() !== undefined && pointedPart() !== id ? "true" : undefined);
  return (
    <div
      aria-hidden="true"
      data-slot="context-meter-bar"
      {...rest}
      class={composeSlotClassName(SLOTS.bar, local.class)}
    >
      <div class={SLOTS.track()}>
        <For each={meter.parts().map(({ id }) => id)} by={(id) => id}>
          {(id, index) => (
            <span
              class={SLOTS.barPart()}
              data-tone={String(index() % 4)}
              data-dim={isDim(id())}
              style={{
                "--part-start": startOf(id()),
                "--part-share": withoutGap(shareOf(partOf(id()))),
                "--part-color": partOf(id())?.color,
              }}
            />
          )}
        </For>
        <span
          class={SLOTS.barPart()}
          data-tone={FREE}
          data-dim={isDim(FREE)}
          style={{ "--part-start": startOf(FREE), "--part-share": Math.max(0, 100 - startOf(FREE)) }}
        />
      </div>
      {markAt() === undefined ? null : <span class={SLOTS.mark()} style={{ "--mark-at": markAt() }} />}
    </div>
  );
};
