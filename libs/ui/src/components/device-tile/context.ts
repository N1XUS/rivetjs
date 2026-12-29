import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content } from "@rivetjs/runtime/jsx-runtime";

import type { DeviceTileLabels } from "./labels.ts";

/** How the device stands: what is true, or what became of a question. */
export type DeviceTileFace = "on" | "off" | "asked" | "unanswered";

/** The device now, and what can be done with it. */
export interface DeviceTileState {
  /** Whether it is on. What is true. */
  value: () => boolean;
  /** What it was asked to be, or `value`. */
  wanted: () => boolean;
  /** How it stands, for a look of your own. */
  state: () => DeviceTileFace;
  /** What it does right now, in words: "82 W", "No answer". */
  status: () => string;
  /** How far its work is, 0 to 1, if it says so. */
  progress: () => number | undefined;
  /** Whether its work is done. */
  isFinished: () => boolean;
  /** What it was asked to be and is not yet. */
  asked: () => boolean | undefined;
  /** Whether it did not answer the last time. */
  isUnanswered: () => boolean;
  /** Whether its details are seen. */
  isOpen: () => boolean;
  /** Asks it to switch, as a press on the switch does. */
  toggle: () => void;
  /** Only in a group: an open tile lies over the others. */
  open: () => void;
  /** Sends an open tile back to its cell. */
  close: () => void;
  /** Icon, Name, Status and Switch, as without a function. */
  defaultChildren: () => Content;
}

/** What the root shares with its parts, more than an app gets. */
export interface DeviceTileContextValue {
  /** The device and what can be done with it, open to apps. */
  tile: DeviceTileState;
  /** Name of the device, seen and spoken. */
  name: () => string;
  /** The picture in the corner, from the app. */
  icon: () => Content;
  /** The line under the large status. */
  detail: () => string | undefined;
  /** The children, when they are no layout. */
  details: () => Content;
  /** Whether nothing of it can be used. */
  isDisabled: () => boolean;
  /** Whether it will switch by itself. */
  isTimed: () => boolean;
  /** Words of the app, and ours for the rest. */
  labels: () => DeviceTileLabels;
}

/** Whether there is a group around, which an open tile can lie over. */
export const GroupContext = createContext(false);

export const DeviceTileContext = createContext<DeviceTileContextValue | null>(null);

/** Gives a part what the root shares, and names the part when there is no root. */
export const useTile = (part: string): DeviceTileContextValue => {
  const context = useContext(DeviceTileContext);
  if (!context) throw new Error(`${part} outside DeviceTile`);
  return context;
};

/** The device and what can be done with it, for a component of yours in the tile. */
export const useDeviceTile = (): DeviceTileState => useTile("useDeviceTile").tile;
