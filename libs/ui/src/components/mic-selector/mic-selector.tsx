// MicSelector: pick a microphone, mute it, see the level, and get out of every permission problem.
// Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Behaviour (devices, permission, mute, preview stream, level) = `@rivetjs/cdk/mic-selector`; this file is markup, classes and
//   words. The preview stream lives as long as `MicSelector.List` is in the page, i.e. while the popover is open.
// - The popover is a standalone cdk Popover anchored to the whole control, not to the chevron: `MuteButton` sits beside the
//   trigger and must stay a plain button.
// - Without children the root renders the parts its `variant` needs; the popover does the same.
import { Dialog } from "@rivetjs/cdk/dialog";
import { resumedId } from "@rivetjs/cdk/id";
import {
  closeMicList,
  createMicSelectorState,
  disposeMicSelector,
  drawMicMeter,
  hasMicLevel,
  isMicDisconnected,
  isMicListOpen,
  isMicMuted,
  micOptions,
  micSelection,
  micStatus,
  micVoice,
  openMicList,
  requestMicrophone,
  selectMicrophone,
  setMicListOpen,
  toggleMicMuted,
  wakeMicMeter,
} from "@rivetjs/cdk/mic-selector";
import type { MicrophoneDevice, MicrophoneOption, MicrophoneStatus, MicSelectorState, MicSelectorStateProps } from "@rivetjs/cdk/mic-selector";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps } from "@rivetjs/cdk/popover";
import type { VoiceSource } from "@rivetjs/cdk/voice";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, onCleanup, useContext } from "@rivetjs/reactivity";
import { Provider, clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { CircleAlert, Headphones, Laptop, LoaderCircle, Mic, MicOff, TriangleAlert } from "lucide";

import { micSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";
import type { MicSelectorVariants } from "../../../styles/src/components/mic-selector/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { LabelRoot } from "../label/label.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import type { ListBoxRootProps } from "../list-box/list-box.tsx";
import { ListBoxItemIndicator, ListBoxItemRoot } from "../list-box-item/list-box-item.tsx";
import type { ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { SurfaceContext } from "../surface/index.ts";
import { WaveformRoot } from "../waveform/waveform.tsx";

/* -------------------------------------------------------------------------------------------------
 * Words
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorLabels {
  /** Name of the control and of the list. */
  microphone: string;
  systemDefault: string;
  mute: string;
  unmute: string;
  /** Visible name of the level row. */
  input: string;
  inputLevel: string;
  tooLoud: string;
  builtIn: string;
  headset: string;
  external: string;
  disconnected: string;
  allow: string;
  tryAgain: string;
  /** Added to the name of the `"icon"` variant while muted. */
  mutedState: string;
  prompt: string;
  requesting: string;
  muted: string;
  denied: string;
  empty: string;
  unavailable: string;
  unsupported: string;
  /** The picked device is unplugged; gets its name. */
  notConnected: (name: string) => string;
}

const LABELS: MicSelectorLabels = {
  microphone: "Microphone",
  systemDefault: "System default",
  mute: "Mute microphone",
  unmute: "Unmute microphone",
  input: "Input",
  inputLevel: "Input level",
  tooLoud: "Too loud",
  builtIn: "Built in",
  headset: "Headset",
  external: "External",
  disconnected: "Disconnected",
  allow: "Allow microphone",
  tryAgain: "Try again",
  mutedState: "Muted",
  prompt: "Allow the microphone to see your devices and check the level.",
  requesting: "Your browser is asking. Choose Allow to go on.",
  muted: "You are muted. Unmute to check the level.",
  denied: "Microphone access is off. Allow it in the site settings next to the address, then try again.",
  empty: "No microphone found. Connect one and it shows up here.",
  unavailable: "The microphone does not start. Another app may be using it.",
  unsupported: "This page cannot use a microphone. Open it over HTTPS or in another browser.",
  notConnected: (name) => `${name} is not connected. Connect it again or pick another microphone.`,
};

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/
type MicSelectorVariant = NonNullable<MicSelectorVariants["variant"]>;

interface MicSelectorContextValue {
  state: MicSelectorState;
  root: () => HTMLElement | null | undefined;
  id: string;
  variant: MicSelectorVariant;
  words: () => Partial<MicSelectorLabels> | undefined;
}

const MicSelectorContext = createContext<MicSelectorContextValue | null>(null);

const useMic = (part: string): MicSelectorContextValue => {
  const context = useContext(MicSelectorContext);
  if (!context) throw new Error(`MicSelector.${part} must be inside a MicSelector`);
  return context;
};

const word = <K extends keyof MicSelectorLabels>(context: MicSelectorContextValue, key: K): MicSelectorLabels[K] => context.words()?.[key] ?? LABELS[key];

const SLOTS: Partial<Record<MicSelectorVariant, ReturnType<typeof micSelectorVariants>>> = {};
const slotsFor = (variant: MicSelectorVariant): ReturnType<typeof micSelectorVariants> => (SLOTS[variant] ??= micSelectorVariants({ variant }));

const nameOf = (context: MicSelectorContextValue, option: MicrophoneOption): string =>
  option.id === null ? word(context, "systemDefault") : (option.device?.label ?? word(context, "microphone"));

const MUTED_WAVE = "muted";
const STATUS_ICONS = {
  prompt: Mic,
  requesting: LoaderCircle,
  ready: MicOff,
  denied: MicOff,
  empty: MicOff,
  unavailable: CircleAlert,
  unsupported: CircleAlert,
} as const;

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorRootProps extends MicSelectorStateProps, Omit<JSX.IntrinsicElements["div"], "class" | "children" | "onError"> {
  /**
   * `"split"`: mute button and picker in one control. `"select"`: a picker as wide as its box, for settings. `"icon"`: one
   * round button that opens the list.
   *
   * @default "split"
   */
  variant?: MicSelectorVariant;
  /** Replaces the built-in English texts. */
  labels?: Partial<MicSelectorLabels>;
  class?: string;
  children?: Content;
}

const STATE_KEYS = [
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

const MicSelectorRoot = (props: MicSelectorRootProps): JSX.Element => {
  const [options, others] = splitLive(props, STATE_KEYS);
  const [local, rest] = splitLive(others, ["variant", "labels", "class", "children", "id"]);
  const root = createRef<HTMLDivElement>();
  const state = createMicSelectorState(options);
  const variant = local.variant ?? "split";
  const id = local.id ?? resumedId();
  const context: MicSelectorContextValue = { state, root, id, variant, words: () => local.labels };
  onCleanup(() => disposeMicSelector(state));
  const body = () => (
    <div
      role="group"
      aria-label={word(context, "microphone")}
      {...rest}
      ref={root}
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
  );
  return (
    <Provider token={MicSelectorContext} value={context}>
      {body()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Mute button
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorMuteButtonProps extends Omit<ButtonRootProps, "onPress" | "children" | "class"> {
  /** Replaces the icon and the small level. */
  children?: Content;
  class?: string;
}

const MicSelectorMuteButton = (props: MicSelectorMuteButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isDisabled"]);
  const context = useMic("MuteButton");
  const { state } = context;
  const slots = slotsFor(context.variant);
  return (
    <ButtonRoot
      variant="tertiary"
      aria-label={() => word(context, isMicMuted(state) ? "unmute" : "mute")}
      {...rest}
      class={composeSlotClassName(slots.muteButton, local.class)}
      isDisabled={!!(local.isDisabled ?? state.props.isDisabled)}
      data-muted={() => (isMicMuted(state) ? "true" : undefined)}
      data-slot="mic-selector-mute-button"
      onPress={() => toggleMicMuted(state)}
    >
      {local.children ?? (
        <>
          <span class={slots.muteIcon()} aria-hidden="true">
            <Icon icon={Mic} size={16} data-icon="on" />
            <Icon icon={MicOff} size={16} data-icon="off" />
          </span>
          {hasMicLevel(state) || isMicMuted(state) ? <MicSelectorBars state={state} class={slots.bars()} /> : null}
        </>
      )}
    </ButtonRoot>
  );
};

/** Five small bars beside the microphone icon. Only there while there is something to show. */
const MicSelectorBars = (props: { state: MicSelectorState; class: string }): JSX.Element => {
  const state = props.state;
  const voice: VoiceSource = micVoice(state);
  return <WaveformRoot aria-hidden="true" class={props.class} variant="live" barCount={5} voice={voice} state={isMicMuted(state) ? MUTED_WAVE : "listening"} />;
};

/* -------------------------------------------------------------------------------------------------
 * Trigger
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorTriggerProps extends Omit<ButtonRootProps, "onPress" | "children" | "class"> {
  /** Replaces the device name (or the icon of the `"icon"` variant). */
  children?: Content;
  class?: string;
}

const MicSelectorTrigger = (props: MicSelectorTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "isDisabled"]);
  const context = useMic("Trigger");
  const { state } = context;
  const slots = slotsFor(context.variant);
  const isIcon = context.variant === "icon";
  const label = (): string => {
    const name = nameOf(context, micSelection(state));
    const states = [isMicDisconnected(state) && word(context, "disconnected"), isIcon && isMicMuted(state) && word(context, "mutedState")];
    return `${word(context, "microphone")}: ${name}${states.map((text) => (text ? `, ${text.toLowerCase()}` : "")).join("")}`;
  };
  return (
    <ButtonRoot
      variant={context.variant === "select" ? "outline" : "tertiary"}
      isIconOnly={isIcon}
      aria-label={label}
      {...rest}
      class={composeSlotClassName(slots.trigger, local.class)}
      isDisabled={!!(local.isDisabled ?? state.props.isDisabled)}
      aria-haspopup="dialog"
      aria-expanded={() => isMicListOpen(state)}
      data-slot="mic-selector-trigger"
      onPress={() => setMicListOpen(state, !isMicListOpen(state))}
    >
      {local.children ??
        (isIcon ? (
          <span class={slots.muteIcon()} aria-hidden="true">
            <Icon icon={Mic} size={16} data-icon="on" />
            <Icon icon={MicOff} size={16} data-icon="off" />
          </span>
        ) : (
          <>
            {isMicDisconnected(state) ? <Icon icon={CircleAlert} size={16} class={slots.alertIcon()} aria-hidden="true" /> : null}
            <span class={slots.value()}>{nameOf(context, micSelection(state))}</span>
            <span class={slots.indicator()} aria-hidden="true" data-open={isMicListOpen(state) ? "true" : undefined} />
          </>
        ))}
    </ButtonRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Popover
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorPopoverProps extends Omit<PopoverPrimitiveProps, "children" | "class" | "isOpen" | "defaultOpen" | "onOpenChange" | "triggerRef"> {
  class?: string;
  children?: Content;
}

const DEFAULT_SURFACE = { variant: "default" as const };

const MicSelectorPopover = (props: MicSelectorPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["class", "children", "placement"]);
  const context = useMic("Popover");
  const { state, root } = context;
  const slots = slotsFor(context.variant);
  const content = () => (
    <PopoverPrimitive
      {...rest}
      class={composeSlotClassName(slots.popover, local.class)}
      data-slot="mic-selector-popover"
      placement={local.placement ?? "bottom start"}
      triggerRef={() => root()}
      isOpen={() => isMicListOpen(state)}
      onOpenChange={(isOpen) => setMicListOpen(state, isOpen)}
    >
      <Dialog aria-label={word(context, "microphone")} class={slots.dialog()}>
        {local.children ?? (
          <>
            <MicSelectorList />
            <div class={slots.foot()}>
              <MicSelectorLevelMeter />
              <MicSelectorStatus />
            </div>
          </>
        )}
      </Dialog>
    </PopoverPrimitive>
  );
  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE}>
      {content()}
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * List
 * -----------------------------------------------------------------------------------------------*/
const DEFAULT_KEY = "system-default";

type Row = MicrophoneOption & { key: string };

interface MicSelectorListProps extends Omit<
  ListBoxRootProps<Row>,
  "items" | "children" | "selectionMode" | "selectedKeys" | "defaultSelectedKeys" | "onSelectionChange" | "disallowEmptySelection"
> {
  /** Renders one row; without it every row is a `MicSelector.Item`. */
  children?: (option: MicrophoneOption) => JSX.Element;
}

const MicSelectorList = (props: MicSelectorListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children"]);
  const context = useMic("List");
  const { state } = context;
  // The list is what needs the devices: while it is in the page, they are watched and the level is read.
  clientEffect(
    () => {
      openMicList(state);
      return () => closeMicList(state);
    },
    { when: "visible" },
  );
  const rows = (): Row[] => micOptions(state).map((option) => ({ ...option, key: option.id ?? DEFAULT_KEY }));
  const render = local.children;
  return (
    <ListBoxRoot<Row>
      aria-label={word(context, "microphone")}
      autoFocus
      {...rest}
      items={rows}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[micSelection(state).id ?? DEFAULT_KEY]}
      onSelectionChange={(keys) => {
        const key = keys === "all" ? undefined : [...keys][0];
        if (key !== undefined) selectMicrophone(state, key === DEFAULT_KEY ? null : String(key));
      }}
      data-slot="mic-selector-list"
    >
      {(option: Row) => (render && !isSlot(render) ? render(option) : <MicSelectorItem option={option} />)}
    </ListBoxRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Item
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorItemProps extends Omit<ListBoxItemRootProps, "id" | "textValue" | "children"> {
  option: MicrophoneOption;
  /** Replaces the icon, the name and the note under it. */
  children?: Content;
}

const KIND_ICONS = { "built-in": Laptop, headset: Headphones, external: Mic } as const;
const KIND_WORDS = { "built-in": "builtIn", headset: "headset", external: "external" } as const satisfies Record<
  MicrophoneDevice["kind"],
  keyof MicSelectorLabels
>;

const MicSelectorItem = (props: MicSelectorItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["option", "children", "class"]);
  const context = useMic("Item");
  const slots = slotsFor(context.variant);
  const { id, device, isDisconnected } = local.option;
  const name = nameOf(context, local.option);
  const note = isDisconnected ? word(context, "disconnected") : id === null ? device?.label : device ? word(context, KIND_WORDS[device.kind]) : undefined;
  return (
    <ListBoxItemRoot
      {...rest}
      id={id ?? DEFAULT_KEY}
      textValue={note ? `${name}, ${note}` : name}
      class={typeof local.class === "function" ? local.class : composeSlotClassName(slots.item, local.class)}
      data-disconnected={isDisconnected ? "true" : undefined}
    >
      {local.children ?? (
        <>
          <Icon icon={isDisconnected ? CircleAlert : KIND_ICONS[device?.kind ?? "external"]} size={16} class={slots.itemIcon()} aria-hidden="true" />
          <div class={slots.itemText()}>
            <LabelRoot>{name}</LabelRoot>
            {note ? <DescriptionRoot>{note}</DescriptionRoot> : null}
          </div>
        </>
      )}
      <ListBoxItemIndicator />
    </ListBoxItemRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Level meter
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorLevelMeterProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  class?: string;
}

const SEGMENTS = Array.from({ length: 16 }, (_, i) => i);

const MicSelectorLevelMeter = (props: MicSelectorLevelMeterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "aria-label"]);
  const context = useMic("LevelMeter");
  const { state } = context;
  const slots = slotsFor(context.variant);
  const meter = createRef<HTMLDivElement>();
  const voice = micVoice(state);
  clientEffect(
    () => {
      const element = meter();
      if (element) return drawMicMeter(element, voice, () => hasMicLevel(state), { clippingText: word(context, "tooLoud") });
    },
    { when: "visible" },
  );
  // A sleeping meter wakes when there is something to read again.
  clientEffect(
    () => {
      const element = meter();
      if (hasMicLevel(state) && element) wakeMicMeter(element);
    },
    { when: "visible" },
  );
  return (
    <div
      {...rest}
      class={composeSlotClassName(slots.level, local.class)}
      data-hidden={micStatus(state) === "ready" && !isMicMuted(state) ? undefined : "true"}
      data-slot="mic-selector-level-meter"
    >
      <span class={slots.levelLabel()} aria-hidden="true">
        <span data-text="input">{word(context, "input")}</span>
        <span data-text="loud">
          <Icon icon={TriangleAlert} size={14} />
          {word(context, "tooLoud")}
        </span>
      </span>
      <div
        ref={meter}
        role="meter"
        aria-label={local["aria-label"] ?? word(context, "inputLevel")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        class={slots.segments()}
      >
        {SEGMENTS.map(() => (
          <span class={slots.segment()} data-segment="" />
        ))}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Status
 * -----------------------------------------------------------------------------------------------*/
interface MicSelectorStatusProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  class?: string;
}

/** What to say and what to offer; `null` when the microphone just works. */
const adviceOf = (context: MicSelectorContextValue): { key: MicrophoneStatus; text: string; action?: string; press?: "ask" | "unmute" } | null => {
  const { state } = context;
  const key = micStatus(state);
  if (key === "ready") return isMicMuted(state) ? { key, text: word(context, "muted"), action: word(context, "unmute"), press: "unmute" } : null;
  if (key === "unavailable" && isMicDisconnected(state)) return { key, text: word(context, "notConnected")(nameOf(context, micSelection(state))) };
  if (key === "prompt") return { key, text: word(context, "prompt"), action: word(context, "allow"), press: "ask" };
  if (key === "denied" || key === "unavailable") return { key, text: word(context, key), action: word(context, "tryAgain"), press: "ask" };
  return { key, text: word(context, key) };
};

const MicSelectorStatus = (props: MicSelectorStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useMic("Status");
  const { state } = context;
  const slots = slotsFor(context.variant);
  const text = (): string => adviceOf(context)?.text ?? "";
  const action = (): string | undefined => adviceOf(context)?.action;
  const key = (): MicrophoneStatus | undefined => adviceOf(context)?.key;
  const icon = () => {
    const status = key();
    return status ? <Icon icon={STATUS_ICONS[status]} size={16} aria-hidden="true" /> : null;
  };
  return (
    <div {...rest} class={composeSlotClassName(slots.status, local.class)} data-status={key()} data-slot="mic-selector-status">
      {key() ? <span class={slots.statusIcon()}>{icon()}</span> : null}
      <p class={slots.statusText()} role="status">
        {text()}
      </p>
      {action() ? (
        <ButtonRoot
          size="sm"
          variant={key() === "prompt" ? "primary" : "secondary"}
          class={slots.statusAction()}
          onPress={() => {
            if (adviceOf(context)?.press === "unmute") toggleMicMuted(state);
            else requestMicrophone(state);
          }}
        >
          {action()}
        </ButtonRoot>
      ) : null}
    </div>
  );
};

export {
  MicSelectorRoot,
  MicSelectorMuteButton,
  MicSelectorTrigger,
  MicSelectorPopover,
  MicSelectorList,
  MicSelectorItem,
  MicSelectorLevelMeter,
  MicSelectorStatus,
};
export type {
  MicSelectorRootProps,
  MicSelectorVariant,
  MicSelectorLabels,
  MicSelectorMuteButtonProps,
  MicSelectorTriggerProps,
  MicSelectorPopoverProps,
  MicSelectorListProps,
  MicSelectorItemProps,
  MicSelectorLevelMeterProps,
  MicSelectorStatusProps,
};
