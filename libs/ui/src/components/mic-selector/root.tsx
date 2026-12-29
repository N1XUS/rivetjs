import { resumedId } from "@rivetjs/cdk/id";
import {
  createMicSelectorState,
  disposeMicSelector,
  isMicListOpen,
  isMicMuted,
  micStatus,
} from "@rivetjs/cdk/mic-selector";
import type { MicSelectorStateProps } from "@rivetjs/cdk/mic-selector";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { MicSelectorContext, slotsFor } from "./context.ts";
import type { MicSelectorContextValue } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { MicSelectorLabels } from "./labels.ts";
import { MicSelectorMuteButton } from "./mute-button.tsx";
import { MicSelectorPopover } from "./popover.tsx";
import { MicSelectorTrigger } from "./trigger.tsx";
import type { MicSelectorVariant } from "./types.ts";

/** What an app passes to `MicSelector`, beside the attributes of a `div`. */
export interface MicSelectorRootProps extends MicSelectorStateProps, Omit<PartProps<"div">, "onError"> {
  /**
   * `"split"`: mute button and picker in one control. `"select"`: a picker as wide as its box, for settings. `"icon"`: one
   * round button that opens the list.
   *
   * @default "split"
   */
  variant?: MicSelectorVariant;
  /** Replaces the built-in English texts. */
  labels?: Partial<MicSelectorLabels>;
}

const STATE_PROPS = [
  "deviceId",
  "defaultDeviceId",
  "onDeviceChange",
  "isMuted",
  "defaultMuted",
  "onMuteChange",
  "devices",
  "getStream",
  "stream",
  "voice",
  "isOpen",
  "defaultOpen",
  "onOpenChange",
  "status",
  "onStatusChange",
  "onError",
  "isDisabled",
] as const satisfies readonly (keyof MicSelectorStateProps)[];

/** Picks a microphone and mutes it. Nothing is asked of the browser before the list is open. */
export const MicSelectorRoot = (props: MicSelectorRootProps): JSX.Element => {
  const [options, others] = splitLive(props, STATE_PROPS);
  const [local, rest] = splitLive(others, ["variant", "labels", "class", "children", "id", "ref"]);
  const root = createRef<HTMLDivElement>();
  const state = createMicSelectorState(options);
  const variant = local.variant ?? "split";
  const id = local.id ?? resumedId();
  const context: MicSelectorContextValue = {
    state,
    root,
    variant,
    label: (key) => local.labels?.[key] ?? DEFAULT_LABELS[key],
  };
  onCleanup(() => disposeMicSelector(state));
  return (
    <Provider token={MicSelectorContext} value={context}>
      <div
        role="group"
        aria-label={context.label("microphone")}
        {...rest}
        ref={(element) => {
          bindRef(element, root as never);
          bindRef(element, local.ref as never);
        }}
        id={id}
        class={composeSlotClassName(slotsFor(variant).base, local.class)}
        data-disabled={options.isDisabled ? "true" : undefined}
        data-muted={isMicMuted(state) ? "true" : undefined}
        data-open={isMicListOpen(state) ? "true" : undefined}
        data-slot="mic-selector"
        data-status={micStatus(state)}
      >
        {local.children ?? (
          <>
            {variant === "split" ? <MicSelectorMuteButton /> : null}
            <MicSelectorTrigger />
            <MicSelectorPopover />
          </>
        )}
      </div>
    </Provider>
  );
};
