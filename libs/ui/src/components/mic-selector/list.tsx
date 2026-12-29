import {
  closeMicList,
  micOptions,
  micSelection,
  openMicList,
  selectMicrophone,
} from "@rivetjs/cdk/mic-selector";
import type { MicrophoneDevice, MicrophoneOption } from "@rivetjs/cdk/mic-selector";
import { Icon } from "@rivetjs/kit/icon";
import { clientEffect } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";
import { CircleAlert, Headphones, Laptop, Mic } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotContent } from "../../utils/slot-content.ts";
import { DescriptionRoot } from "../description/description.tsx";
import { LabelRoot } from "../label/label.tsx";
import { ListBoxItemIndicator, ListBoxItemRoot } from "../list-box-item/list-box-item.tsx";
import type { ListBoxItemRootProps } from "../list-box-item/list-box-item.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import type { ListBoxRootProps } from "../list-box/list-box.tsx";
import { nameOf, slotsFor, useMic } from "./context.ts";
import type { MicSelectorContextValue } from "./context.ts";
import type { MicSelectorSlot } from "./types.ts";

/** Key of the first row in the list, which has no id of its own. */
const DEFAULT_KEY = "system-default";

/** An option with the key that the list needs. */
interface Row extends MicrophoneOption {
  /** Id of the device, or a word of ours for the system default. */
  key: string;
}

/** What the selector decides about the list, so an app cannot. */
type OwnListProps =
  | "items"
  | "children"
  | "selectionMode"
  | "selectedKeys"
  | "defaultSelectedKeys"
  | "onSelectionChange"
  | "disallowEmptySelection";

/** Props of the list, which takes every other prop of `ListBox`. */
export interface MicSelectorListProps extends Omit<ListBoxRootProps<Row>, OwnListProps> {
  /** Renders one row; without it every row is a `MicSelector.Item`. */
  children?: (option: MicrophoneOption) => JSX.Element;
}

/** The microphones. While it is in the page they are watched, and the level is read. */
export const MicSelectorList = (props: MicSelectorListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children"]);
  const { label, state } = useMic("MicSelector.List");
  clientEffect(
    () => {
      openMicList(state);
      return () => closeMicList(state);
    },
    { when: "visible" },
  );
  /** Lists the options with their keys. */
  const rows = (): Row[] => micOptions(state).map((option) => ({ ...option, key: option.id ?? DEFAULT_KEY }));
  const render = local.children;
  return (
    <ListBoxRoot<Row>
      aria-label={label("microphone")}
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

/** What the function child of a row gets. */
export interface MicSelectorItemState {
  /** Name of the microphone, or "System default". */
  name: string;
  /** What stands under the name: "Built in", the device behind the system default, "Disconnected". */
  note: string | undefined;
  /** What sort of microphone it is, `undefined` while the default device is not known. */
  kind: MicrophoneDevice["kind"] | undefined;
  /** Whether it is the picked microphone and unplugged. */
  isDisconnected: boolean;
}

/** Props of a row, which takes every other prop of `ListBox.Item`. */
export interface MicSelectorItemProps extends Omit<ListBoxItemRootProps, "id" | "textValue" | "children"> {
  /** The microphone of the row, from the function child of `List`. */
  option: MicrophoneOption;
  /** An icon of yours, `null` for none. @default by the kind of device */
  icon?: Content | null;
  /** Replaces the icon, the name and the note under it; a function gets them. The check mark stays. */
  children?: MicSelectorSlot<MicSelectorItemState>;
}

const KIND_ICONS = { "built-in": Laptop, headset: Headphones, external: Mic } as const;
const KIND_LABELS = { "built-in": "builtIn", headset: "headset", external: "external" } as const;

/** One microphone: icon, name, a note under it, and a check mark on the picked one. */
export const MicSelectorItem = (props: MicSelectorItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["option", "icon", "children", "class"]);
  const context = useMic("MicSelector.Item");
  const slots = slotsFor(context.variant);
  const { id, device, isDisconnected } = local.option;
  const name = nameOf(context, local.option);
  const note = noteOf(context, local.option);
  const ownIcon = isDisconnected ? CircleAlert : KIND_ICONS[device?.kind ?? "external"];
  /** Draws our icon, that of the app, or none. */
  const icon = (): Content => {
    if (local.icon === undefined)
      return <Icon icon={ownIcon} size={16} class={slots.itemIcon()} aria-hidden="true" />;
    if (local.icon === null) return null;
    return (
      <span class={slots.itemIcon()} aria-hidden="true">
        {local.icon}
      </span>
    );
  };
  return (
    <ListBoxItemRoot
      {...rest}
      id={id ?? DEFAULT_KEY}
      textValue={note ? `${name}, ${note}` : name}
      class={typeof local.class === "function" ? local.class : composeSlotClassName(slots.item, local.class)}
      data-disconnected={isDisconnected ? "true" : undefined}
    >
      {slotContent({ name, note, kind: device?.kind, isDisconnected }, local.children, () => (
        <>
          {icon()}
          <div class={slots.itemText()}>
            <LabelRoot>{name}</LabelRoot>
            {note ? <DescriptionRoot>{note}</DescriptionRoot> : null}
          </div>
        </>
      ))}
      <ListBoxItemIndicator />
    </ListBoxItemRoot>
  );
};

/** Picks what stands under the name: unplugged, the device behind the default, or the kind of device. */
const noteOf = ({ label }: MicSelectorContextValue, option: MicrophoneOption): string | undefined => {
  const { id, device, isDisconnected } = option;
  if (isDisconnected) return label("disconnected");
  if (id === null) return device?.label;
  return device && label(KIND_LABELS[device.kind]);
};
