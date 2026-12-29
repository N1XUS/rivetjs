import { deviceFace, wantedOf, type DeviceFace } from "@rivetjs/cdk/device";
import { Slider as SliderPrimitive } from "@rivetjs/cdk/slider";
import type { SliderProps as SliderPrimitiveProps, SliderRenderProps } from "@rivetjs/cdk/slider";
import { signal, untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";
import { cellSliderVariants } from "../../../styles/src/components/cell-slider/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { readGiven, storeGiven, type Given } from "../../utils/given.ts";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CellSliderContext } from "./context.ts";
import type { Cell } from "./context.ts";
import {
  CellSliderFill,
  CellSliderIcon,
  CellSliderLabel,
  CellSliderOutput,
  CellSliderThumb,
  CellSliderTrack,
} from "./parts.tsx";
import { DEV } from "#dev";

/** What an app passes to `CellSlider`: the value and its range, the words, and what a tap does. */
interface CellSliderRootProps extends Omit<SliderPrimitiveProps<number>, "orientation">, CellSliderVariants {
  /** The name of the cell. Only without `children`, when all the other parts are drawn too. */
  label?: Content;
  /** Stands before the label, above it in a square. Only without `children`. */
  icon?: Content;
  /**
   * What a tap does. `"jump"`: the value goes to where the finger is. `"toggle"`: off, and back to what it was; the cell is then
   * grabbed anywhere and moves from where it stands, and Enter and Space do what a tap does.
   *
   * @default "jump"
   */
  tap?: "jump" | "toggle";
  /** With `tap="toggle"`: where a tap turns it on when nothing is known of before. @default maxValue */
  onValue?: number;
  /** With `tap="toggle"`: how far an arrow key goes. @default step */
  keyStep?: number;
  /**
   * For a slow device: what was asked and is not true yet. The cell stands on it, pale, and is full up to `value`. Left out or
   * `undefined`, nothing is on its way.
   */
  asked?: number | (() => number | undefined);
  /** The device did not answer. `value` is still what is true. */
  isUnanswered?: boolean | (() => boolean);
  /** With `tap="toggle"`: a tap on a cell without an answer asks again. */
  onRetry?: () => void;
}

/** Our own props, which the slider of the cdk must not get. */
const LOCAL = [
  "asked",
  "children",
  "class",
  "icon",
  "isUnanswered",
  "keyStep",
  "label",
  "onRetry",
  "onValue",
  "shape",
  "tap",
  "variant",
] as const;

/** A slider that is a whole cell of a list, or a tile. Without `children` it draws all its parts itself. */
const CellSliderRoot = (props: CellSliderRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, LOCAL);
  if (DEV && local.children !== undefined) DEV.shorthandIgnored("CellSlider", local, ["label"]);
  const isToggle = untrack(() => local.tap === "toggle");
  const hasDevice = "asked" in props || "isUnanswered" in props;
  const device = hasDevice ? createDeviceValue(props) : undefined;
  const cell = isToggle || device ? createCell(local, isToggle, device) : undefined;
  const contextValue: CellSliderContext = hasLiveProp(local, ["variant"])
    ? {
        inCell: true,
        cell,
        /** The colour of the cell, read again when it changes. */
        get variant() {
          return local.variant;
        },
      }
    : { inCell: true, cell, variant: local.variant };
  /** The class of the cell, ours and the app's together. */
  const classOf = (): string | ((values: SliderRenderProps) => string) =>
    composeTwRenderProps(
      local.class as never,
      cellSliderVariants({ shape: local.shape, variant: local.variant }).base(),
    );
  const cls = hasLiveProp(local, ["class", "shape", "variant"])
    ? (values: SliderRenderProps) => renderClass(classOf(), values)
    : classOf();
  const deviceProps = device
    ? { value: device.wanted, defaultValue: undefined, onChange: device.change }
    : undefined;

  /** The slider, made in the provider: JSX is built at once, and the parts need the context. */
  const content = () => (
    <SliderPrimitive
      data-slot="cell-slider"
      data-face={cell ? cell.face() : undefined}
      data-tap={isToggle ? "toggle" : undefined}
      {...(rest as object)}
      {...(deviceProps as object)}
      orientation="horizontal"
      class={cls as never}
    >
      {local.children !== undefined ? (
        (local.children as Content)
      ) : (
        <>
          <CellSliderTrack>
            <CellSliderFill />
            <CellSliderThumb />
          </CellSliderTrack>
          {local.icon !== undefined && <CellSliderIcon>{local.icon}</CellSliderIcon>}
          {local.label !== undefined && <CellSliderLabel>{local.label}</CellSliderLabel>}
          <CellSliderOutput />
        </>
      )}
    </SliderPrimitive>
  );
  return (
    <Provider token={CellSliderContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** What the parts have to know of a cell that is tapped or has a device. The app can change most of it later. */
const createCell = (
  local: Pick<CellSliderRootProps, "keyStep" | "label" | "onRetry" | "onValue">,
  isToggle: boolean,
  device: DeviceValue | undefined,
): Cell => {
  return {
    isToggle,
    hasDevice: !!device,
    onValue: () => local.onValue,
    keyStep: () => local.keyStep,
    truth: () => device?.truth() ?? 0,
    face: () => device?.face() ?? "ok",
    retry: () => local.onRetry,
    letters: untrack(() => (typeof local.label === "string" ? local.label.length : 0)),
  } satisfies Cell;
};

/** The value of a cell with a slow device behind it. */
interface DeviceValue {
  /** What is true, as the app or we ourselves know it. */
  truth: () => number;
  /** Where the slider stands: on what was asked, else on what is true. */
  wanted: () => number;
  /** Whether the device is fine, was asked for something, or did not answer. */
  face: () => DeviceFace;
  /** Takes a new value from the slider and tells the app. */
  change: (next: number) => void;
}

/** Makes the slider stand on `asked ?? value`. It writes only to a Signal of the app, never to what is true. */
function createDeviceValue(props: CellSliderRootProps): DeviceValue {
  const own = signal(untrack(() => props.defaultValue ?? props.minValue ?? 0));
  /** What is true: the value of the app, else the last one we were moved to. */
  const truth = (): number => readGiven(props.value as Given<number> | undefined) ?? own();
  /** What the cdk needs to know to tell where a device stands. */
  const state = () => ({
    value: truth(),
    asked: readGiven(props.asked),
    isUnanswered: readGiven(props.isUnanswered),
  });
  return {
    truth,
    wanted: () => wantedOf(state()),
    face: () => deviceFace(state()),
    change: (next: number) => {
      storeGiven(untrack(() => props.value) as Given<number> | undefined, own, next);
      props.onChange?.(next);
    },
  } satisfies DeviceValue;
}

export { CellSliderRoot };
export type { CellSliderRootProps, SliderRenderProps as CellSliderRenderProps };
