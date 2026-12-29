import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { readGiven } from "../../utils/given.ts";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { isRunning, PromptInputContext, textOf } from "./context.ts";
import type { PromptInputContextValue, PromptInputLayout, PromptInputStatus } from "./context.ts";
import { shrinkField } from "./field-size.ts";

const SLOTS = promptInputVariants();

/** What an app passes to `PromptInput`: the text, how the run stands, and what Send and Stop do. */
export interface PromptInputRootProps extends Omit<PartProps<"div">, "onSubmit"> {
  /** Controlled text (value, Signal or accessor). */
  value?: string | (() => string);
  /** The text at the start, when the composer holds it. @default "" */
  defaultValue?: string;
  /** Called with the text after every change of it. */
  onValueChange?: (value: string) => void;
  /** Submit requested (Enter / Send) with the current text. */
  onSubmit?: (value: string) => void;
  /** `flyMessage` from `@rivetjs/ui/message-flight`: the text you send flies to its place in the conversation. Called before `onSubmit`. */
  flight?: (composer: Element) => unknown;
  /** Stop requested (Send while submitted / streaming). */
  onStop?: () => void;
  /** Run state. Value or accessor. @default "ready" */
  status?: PromptInputStatus | (() => PromptInputStatus);
  /** Turns the whole composer off. Value or accessor. @default false */
  isDisabled?: boolean | (() => boolean);
  /** Disable the textarea while submitted / streaming. @default true */
  lockInputOnRun?: boolean;
  /** Max textarea height (px number or CSS length). @default 240 */
  maxHeight?: number | string;
  /** Size of the text and the room around it. @default "md" */
  size?: "sm" | "md" | "lg";
  /** How much the composer stands out from the page. @default "primary" */
  variant?: "primary" | "secondary";
  /** How the parts stand. Read once. @default "stacked" */
  layout?: PromptInputLayout;
}

/** The composer of a chat: it holds the text and connects the field with Send. Nothing runs before the first key or press. */
export const PromptInputRoot = (props: PromptInputRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "children",
    "style",
    "value",
    "defaultValue",
    "onValueChange",
    "onSubmit",
    "flight",
    "onStop",
    "status",
    "isDisabled",
    "lockInputOnRun",
    "maxHeight",
    "size",
    "variant",
    "layout",
  ]);
  const given = accessorIfLive(local, "value") as string | (() => string) | undefined;
  const state = controllable<string>(given, local.defaultValue ?? "", local.onValueChange);
  /** Reads how the run stands. */
  const status = (): PromptInputStatus => readGiven(local.status) ?? "ready";
  /** Tells whether the whole composer is off. */
  const disabled = (): boolean => readGiven(local.isDisabled) === true;
  const { flight, onStop, onSubmit } = local;
  const maxHeight = local.maxHeight ?? 240;
  const layout = local.layout ?? "stacked";
  const context: PromptInputContextValue = {
    state,
    status,
    disabled,
    lockInputOnRun: local.lockInputOnRun !== false,
    layout,
    submit(from) {
      const text = textOf(context);
      if (disabled() || isRunning(status()) || !text.trim()) return;
      const composer = (from as Element | null | undefined)?.closest("[data-slot=prompt-input]");
      if (composer) flight?.(composer);
      onSubmit?.(text);
      const field = composer?.querySelector("textarea");
      if (field) queueMicrotask(() => shrinkField(field, layout));
      if (state.isControlled) return;
      setControlledValue(state, "");
      context.reset?.();
    },
    stop: () => onStop?.(),
  };
  /** Draws the composer. Called inside the provider, where the parts can read the context. */
  const body = () => (
    <div
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-status={status}
      data-layout={layout}
      data-size={local.size ?? "md"}
      data-variant={local.variant ?? "primary"}
      data-disabled={() => (disabled() ? "true" : undefined)}
      data-slot="prompt-input"
      style={{
        "--prompt-input-max-height": typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight,
        ...styleOf(local.style),
      }}
      {...rest}
    >
      {local.children}
    </div>
  );
  return (
    <Provider token={PromptInputContext} value={context}>
      {body()}
    </Provider>
  );
};
