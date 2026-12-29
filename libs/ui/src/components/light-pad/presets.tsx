import { isSameTone, toneCss } from "@rivetjs/cdk/light-tone";
import type { LightPreset } from "@rivetjs/cdk/light-tone";
import { computed, untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartChildren } from "../../utils/part-props.ts";
import {
  ColorSwatchPickerItem,
  ColorSwatchPickerRoot,
  ColorSwatchPickerSwatch,
} from "../color-swatch-picker/color-swatch-picker.tsx";
import type {
  ColorSwatchPickerItemProps,
  ColorSwatchPickerRootProps,
} from "../color-swatch-picker/color-swatch-picker.tsx";
import { usePadContext } from "./context.ts";

const SLOTS = lightPadVariants();
const NO_PRESET = "#00000000";

/** Props of the picker that belong to the pad, so an app cannot set them. */
type OwnedByPad = "children" | "class" | "defaultValue" | "onChange" | "value";

/** Props of the ready lights: those of a [ColorSwatchPicker](/components/color-swatch-picker/), except what is chosen. */
export interface LightPadPresetsProps extends Omit<ColorSwatchPickerRootProps, OwnedByPad> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands for one ready light of this kind. @default a Preset for each */
  children?: (preset: () => LightPreset) => Content;
}

/** The ready lights of the kind that is on, a listbox. A button of yours stands beside it, not in it. */
export const LightPadPresets = (props: LightPadPresetsProps): JSX.Element => {
  const { state } = usePadContext("LightPad.Presets");
  // A row of its own for every kind: it comes in anew.
  return (
    <>
      {state.kind() === "white" ? <PresetRow {...props} /> : null}
      {state.kind() === "color" ? <PresetRow {...props} /> : null}
      {state.kind() === "gradient" ? <PresetRow {...props} /> : null}
    </>
  );
};

/** The picker for one kind of light, drawn anew when its list becomes another one. */
const PresetRow = (props: LightPadPresetsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { choosePreset, labels, state } = usePadContext("LightPad.Presets");
  const drawOwn = untrack(() => local.children);
  // Not a `For`: on a resumed page a ListBox loses the rows of a `For` with one or two of them.
  const presets = computed(state.presets, { equals: isSameList });
  /** The key of the ready light that is on, if it is one. */
  const chosen = (): string => {
    const { tone } = state.light();
    const found = state.presets().find((preset) => isSameTone(preset.tone, tone));
    return found ? keyOf(found) : NO_PRESET;
  };
  return (
    <ColorSwatchPickerRoot
      aria-label={labels().presets}
      {...rest}
      class={composeSlotClassName(SLOTS.presets, local.class)}
      // The function, not its result: the picker reads a plain color once.
      value={chosen}
      onChange={(color) => {
        const key = color.toString("hex").toLowerCase();
        const preset = untrack(state.presets).find((one) => keyOf(one) === key);
        if (preset) choosePreset(preset);
      }}
    >
      {() =>
        presets().map((preset) => (drawOwn ? drawOwn(() => preset) : <LightPadPreset preset={preset} />))
      }
    </ColorSwatchPickerRoot>
  );
};

/** What a function child of `Preset` can read and do. */
export interface LightPadPresetState {
  /** The ready light this part stands for. */
  preset: () => LightPreset;
  /** The name of the ready light, such as "Candle". */
  name: () => string;
  /** Whether the lamp shows this light right now. */
  isSelected: () => boolean;
  /** Sets this light and keeps the brightness as it is. */
  choose: () => void;
  /** The round picture of the light, as we draw it. */
  defaultChildren: () => Content;
}

/** Props of one ready light in the row. */
export interface LightPadPresetProps extends Omit<
  ColorSwatchPickerItemProps,
  "children" | "class" | "color" | "textValue"
> {
  /** One of `presets`, as `Presets` hands it over. */
  preset: LightPreset;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** A picture of yours for the light. @default the light as a round picture */
  children?: PartChildren<LightPadPresetState>;
}

/** One ready light. Its name for screen readers and typing is that of the preset, whatever is drawn. */
export const LightPadPreset = (props: LightPadPresetProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "preset"]);
  const { choosePreset, state } = usePadContext("LightPad.Preset");
  /** Tells whether this light cannot be chosen now. */
  const isOff = (): boolean => state.isDisabled() || !!local.isDisabled;
  const preset: LightPadPresetState = {
    preset: () => local.preset,
    name: () => local.preset.name,
    isSelected: () => isSameTone(local.preset.tone, state.light().tone),
    choose() {
      if (!untrack(isOff)) choosePreset(local.preset);
    },
    defaultChildren: () => (
      <ColorSwatchPickerSwatch
        class={SLOTS.swatch()}
        colorName={local.preset.name}
        style={{ "--light-pad-swatch": toneCss(local.preset.tone) }}
      />
    ),
  };
  return (
    <ColorSwatchPickerItem
      {...rest}
      class={composeSlotClassName(SLOTS.preset, local.class)}
      color={keyOf(local.preset)}
      isDisabled={isOff()}
      textValue={local.preset.name}
    >
      {local.children === undefined ? preset.defaultChildren() : renderChildren(local.children, preset)}
    </ColorSwatchPickerItem>
  );
};

/**
 * Makes the color by which the picker knows a ready light. It comes from name and colors together: two gradients may share a color,
 * and the list may change.
 */
const keyOf = ({ name, tone }: LightPreset): string => {
  let hash = 0x811c9dc5;
  for (const letter of `${tone.kind} ${name} ${toneCss(tone)}`)
    hash = Math.imul(hash ^ letter.codePointAt(0)!, 0x01000193);
  return `#${((hash >>> 0) & 0xffffff).toString(16).padStart(6, "0")}`;
};

/** Tells whether two lists hold the same ready lights, so that nothing has to be drawn again. */
const isSameList = (a: readonly LightPreset[], b: readonly LightPreset[]): boolean =>
  a.length === b.length && a.every((preset, index) => keyOf(preset) === keyOf(b[index]!));
