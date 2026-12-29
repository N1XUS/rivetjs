import type { DeviceState } from "@rivetjs/cdk/device";
import { homeDevices, houseDevices, levelOf } from "@rivetjs/cdk/home-plan";
import type { HomeDevice, HomeDeviceValue } from "@rivetjs/cdk/home-plan";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useHomeContext } from "./context.ts";
import { styleOf } from "../../utils/given-style.ts";
import { SLOTS } from "./slots.ts";

/** One device and how it is, for a function inside `HomePlan.Device`. */
export interface HomePlanDeviceState {
  /** The device itself, `undefined` when the plan has none with this id. */
  device: () => HomeDevice | undefined;
  /** What is true, asked and unanswered. */
  state: () => DeviceState<HomeDeviceValue> | undefined;
  /** How bright or how far open, 0 to 1. */
  level: () => number;
  /** The same in words: "80%", "Closed", "No answer". */
  text: () => string;
  /** Calls `onDevicePress`, as a press does. */
  press: () => void;
}

/** Props of `HomePlan.Devices`, which repeats something for each device. */
export interface HomePlanDevicesProps {
  /** What stands for one device. @default a Device for each */
  children?: (device: () => HomeDevice) => Content;
}

/** The devices of the open room. On the whole home they would be too small to hit. */
export const HomePlanDevices = (props: HomePlanDevicesProps): JSX.Element => {
  const { home, isAlone, opened } = useHomeContext("HomePlan.Devices");
  const own = untrack(() => props.children);
  /** The devices of the open room, none while a layer wants to be alone. */
  const devices = (): HomeDevice[] =>
    homeDevices(home.plan()).filter(({ room }) => room !== undefined && room === opened() && !isAlone());
  return (
    <For each={devices()} by={(device) => device.id}>
      {(device) => (own ? own(device) : <HomePlanDevice device={device()} />)}
    </For>
  );
};

/** Props of `HomePlan.Device`, the button on one device. */
export interface HomePlanDeviceProps extends ElementProps<"button"> {
  /** A device of the plan (`homeDevices(plan)`), or its id. */
  device: HomeDevice | string;
  /** In the middle of the button. @default nothing: the lamp, the blind or the door of the picture is seen */
  children?: PartChildren<HomePlanDeviceState>;
}

/** The button on a lamp, a blind or a door. It is hidden while a room is open that it does not belong to. */
export const HomePlanDevice = (props: HomePlanDeviceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "device", "onClick", "ref", "style"]);
  const { home, isAlone, opened, press, whole } = useHomeContext("HomePlan.Device");
  /** The device itself, found by its id when that was given. */
  const device = (): HomeDevice | undefined => {
    const wanted = local.device;
    return typeof wanted === "string" ? houseDevices(whole()).find(({ id }) => id === wanted) : wanted;
  };
  /** How it is, in words. */
  const text = (): string => {
    const one = device();
    return one ? home.textOf(one) : "";
  };
  /** What is known of it. */
  const now = (): DeviceState<HomeDeviceValue> | undefined => home.states()[device()?.id ?? ""];
  /** Whether it is on another floor of the house, or too small because all of them are shown. */
  const isElsewhere = (): boolean => {
    if (!home.floor()) return false;
    return home.isWhole() || !homeDevices(home.plan()).some(({ id }) => id === device()?.id);
  };
  /** Whether nobody can press it now. */
  const isAway = (): boolean =>
    (opened() !== null && opened() !== device()?.room) || isElsewhere() || isAlone();
  const state: HomePlanDeviceState = {
    device,
    state: now,
    level: () => levelOf(now()?.value),
    text,
    press() {
      const one = untrack(device);
      if (one) press(one);
    },
  };
  return (
    <button
      type="button"
      aria-label={device() && `${device()!.name}, ${text()}`}
      data-slot="home-plan-device"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.device, local.class)}
      data-away={isAway() ? "true" : undefined}
      data-home-plan-device={device()?.id}
      style={{ ...styleOf(local.style), "--left": device()?.at[0], "--top": device()?.at[1] }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.press();
      }}
    >
      {renderChildren(local.children, state)}
    </button>
  );
};
