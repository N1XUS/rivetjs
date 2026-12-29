import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { contextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { useMeter } from "./context.ts";
import type { DivProps } from "./types.ts";

const SLOTS = contextMeterVariants();

/** What happens next, and the button that does it now. Draws nothing without `cleanupAt` and `onCleanup`. */
export const ContextMeterFooter = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { meter, label, tokensText, freed, markAt, hasCleanup } = useMeter("ContextMeter.Footer");
  /** Picks the words: a running cleanup, what it freed, or what is left. */
  const text = (): string => {
    if (meter.isCleaning()) return label("cleaning");
    if (freed() !== undefined) return label("freed")(tokensText(freed()!));
    const left = meter.left();
    if (left === undefined) return "";
    return left > 0 ? label("untilCleanup")(tokensText(left)) : label("cleanupDue");
  };
  const isEmpty = local.children === undefined && untrack(markAt) === undefined && !untrack(hasCleanup);
  if (isEmpty) return null as never;
  return (
    <div data-slot="context-meter-footer" {...rest} class={composeSlotClassName(SLOTS.footer, local.class)}>
      {local.children ?? (
        <>
          {markAt() === undefined ? null : <span aria-hidden="true" class={SLOTS.mark()} />}
          <TextSwapRoot animation="status" class={SLOTS.remaining()} role="status">
            {text()}
          </TextSwapRoot>
          {hasCleanup() ? (
            <ButtonRoot
              class={SLOTS.cleanup()}
              isDisabled={meter.isCleaning()}
              size="sm"
              variant={meter.isNearlyFull() ? "primary" : "tertiary"}
              onPress={meter.cleanup}
            >
              {label("cleanup")}
            </ButtonRoot>
          ) : null}
        </>
      )}
    </div>
  );
};
