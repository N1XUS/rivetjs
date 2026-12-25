// LightPad: the light of a lamp under one finger: a white tone, a color, or a gradient of three.
// Spec: docs/design/specs/2026-12-24-home-components-design.md.
// - The field is one `ColorArea` for all three kinds of light, the ready lights are a `ColorSwatchPicker`, brightness is a `CellSlider`,
//   the kinds are a `Segment`: this file has no pointer code. A white tone travels as a hue of the area (warm 0, cool 360), a color with
//   its hue turned by `HUE_START`, so that red lies in the middle of the field and not on both edges.
// - It never talks to a lamp. `value` is what is true, `asked` what was asked and is not true yet, `isUnanswered` that nothing came back.
import type { Color } from "@rivetjs/cdk/color";
import { parseColor } from "@rivetjs/cdk/color";
import { deviceFace, wantedOf } from "@rivetjs/cdk/device";
import { tick } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import {
  HUE_START,
  KELVIN_RANGE,
  LIGHT_PRESETS,
  hexOf,
  hueOf,
  isSameTone,
  kelvinAt,
  kelvinRgb,
  kelvinShare,
  lightColor,
  toneAs,
  toneCss,
  toneRgb,
} from "@rivetjs/cdk/light-tone";
import type { KelvinRange, LightKind, LightPreset, LightTone, LightValue } from "@rivetjs/cdk/light-tone";
import { computed, createContext, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { CellSliderRoot } from "../cell-slider/cell-slider.tsx";
import { ColorAreaLine, ColorAreaRoot, ColorAreaThumb } from "../color-area/color-area.tsx";
import { ColorSwatchPickerItem, ColorSwatchPickerRoot, ColorSwatchPickerSwatch } from "../color-swatch-picker/color-swatch-picker.tsx";
import { SegmentItem, SegmentRoot } from "../segment/segment.tsx";

const SLOTS = lightPadVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> & { class?: string; children?: Content };
type Live<T> = T | Signal<T> | (() => T);

/** Every word of the pad. */
interface LightPadLabels {
  white: string;
  color: string;
  gradient: string;
  /** Name of the three kinds of light. */
  modes: string;
  /** Name of the dot. */
  light: string;
  /** Name of the ready lights. */
  presets: string;
  brightness: string;
  /** A white tone, with its kelvin. */
  kelvin: (kelvin: number) => string;
  /** A gradient that is not one of the ready ones. */
  ownGradient: string;
  /** Under the name when the lamp did not answer. */
  unanswered: string;
  retry: string;
}

const LABELS: LightPadLabels = {
  white: "White",
  color: "Color",
  gradient: "Gradient",
  modes: "Kind of light",
  light: "Light",
  presets: "Ready lights",
  brightness: "Brightness",
  kelvin: (kelvin) => `${kelvin} K`,
  ownGradient: "Your gradient",
  unanswered: "Didn’t answer",
  retry: "Try again",
};

const KINDS = ["white", "color", "gradient"] as const;
/** So close to a ready white tone the dot drops into it, in shares of the scale. */
const CATCH = 0.018;
/** One step of a key on the white scale, and with Shift. */
const KEY = 0.02;
const FAR_KEY = 0.1;
/** The last hue of the scale: 360 would be written as 0, the other end. */
const LAST = 359.9;

interface Pad {
  label: () => string | undefined;
  labels: () => LightPadLabels;
  light: () => LightValue;
  kind: () => LightKind;
  modes: () => readonly LightKind[];
  presets: () => readonly LightPreset[];
  range: () => KelvinRange;
  isDisabled: () => boolean;
  isUnanswered: () => boolean;
  /** What the light is called: "Warm white", "2850 K", "Pale blue". */
  name: () => string;
  /** The finger is on the field: words change at once. */
  isHeld: () => boolean;
  hold: (isHeld: boolean) => void;
  put: (light: LightValue) => void;
  end: () => void;
  retry: (() => void) | undefined;
}

const LightPadContext = createContext<{ pad?: Pad }>({});
const usePad = (): Pad => {
  const { pad } = useContext(LightPadContext);
  if (!pad) throw new Error("A part of LightPad must be inside a LightPad.");
  return pad;
};

/* -------------------------------------------------------------------------------------------------
 * LightPad Root
 * -----------------------------------------------------------------------------------------------*/
interface LightPadRootProps extends DivProps {
  /** Name of the lamp: "Floor lamp". */
  label?: string;
  /** The light that is on, an accessor or a two-way Signal. Without `brightness` there is no slider for it. */
  value?: Live<LightValue>;
  /** @default warm white */
  defaultValue?: LightValue;
  /** What the lamp was asked for and has not done yet. The pad stands on it, pale. */
  asked?: LightValue | (() => LightValue | undefined);
  /** The lamp did not answer. The pad stands on `value` and offers another try. */
  isUnanswered?: boolean | (() => boolean);
  /** With every step of the finger. */
  onChange?: (light: LightValue) => void;
  /** The finger is up, or a key, a kind or a ready light was pressed. */
  onChangeEnd?: (light: LightValue) => void;
  /** "Try again" was pressed. */
  onRetry?: () => void;
  /** What the lamp can do. The rest is switched off. @default all three */
  modes?: readonly LightKind[];
  /** The warmest and the coolest white of the lamp. @default [2200, 6500] */
  kelvinRange?: KelvinRange;
  /** Ready lights of every kind. @default LIGHT_PRESETS */
  presets?: readonly LightPreset[];
  /** Words in another language. */
  labels?: Partial<LightPadLabels>;
  isDisabled?: boolean;
  /** Parts of your own choice. By default `Header`, `Modes`, `Field`, `Presets` and `Brightness`. */
  children?: Content;
}

/** The light as three colors, equal ones for a light that has only one: that way every kind fades into every other. */
const toneColors = (tone: LightTone): Record<string, string> => {
  const colors = toneRgb(tone).map(hexOf);
  const at = (index: number): string => colors[Math.min(index, colors.length - 1)] ?? "#ffffff";
  return { "--light-pad-tone-1": at(0), "--light-pad-tone-2": at(1), "--light-pad-tone-3": at(2) };
};

const START: LightValue = { tone: { kind: "white", kelvin: 2700 }, brightness: 1 };
const read = <T,>(value: Live<T> | undefined): T | undefined => (typeof value === "function" ? (value as () => T)() : value);

const LightPadRoot = (props: LightPadRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "aria-label",
    "asked",
    "children",
    "class",
    "defaultValue",
    "isDisabled",
    "isUnanswered",
    "kelvinRange",
    "label",
    "labels",
    "modes",
    "onChange",
    "onChangeEnd",
    "onRetry",
    "presets",
    "value",
  ]);
  const { locale } = useLocale();
  const own = signal(untrack(() => local.defaultValue ?? START));
  const state = () => ({ value: read(local.value) ?? own(), asked: read(local.asked), isUnanswered: read(local.isUnanswered) });
  const light = computed((): LightValue => wantedOf(state()));
  const face = computed(() => deviceFace(state()));
  const kind = computed(() => light().tone.kind);
  const labels = (): LightPadLabels => ({ ...LABELS, ...local.labels });
  const presets = (): readonly LightPreset[] => local.presets ?? LIGHT_PRESETS;
  const isHeld = signal(false);
  const isChanged = signal(false);
  /** How bright it was before it was turned off. */
  let back = 0.7;
  const pad: Pad = {
    label: () => local.label,
    labels,
    light,
    kind,
    modes: () => local.modes ?? KINDS,
    presets,
    range: () => local.kelvinRange ?? KELVIN_RANGE,
    isDisabled: () => !!local.isDisabled,
    isUnanswered: () => face() === "unanswered",
    name: () => {
      const { tone } = light();
      const ready = presets().find((preset) => isSameTone(preset.tone, tone));
      if (ready) return ready.name;
      if (tone.kind === "white") return labels().kelvin(Math.round(tone.kelvin / 50) * 50);
      if (tone.kind === "gradient") return labels().ownGradient;
      const name = parseColor(hexOf(toneRgb(tone)[0]!)).getColorName(locale);
      return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
    },
    isHeld,
    hold: (next) => isHeld.set(next),
    put(wish) {
      const now = untrack(light);
      if (now.brightness) back = now.brightness;
      // Who chooses a color for a lamp that is off wants to see it.
      const next = wish.brightness === 0 && wish.tone !== now.tone ? { ...wish, brightness: back } : wish;
      if (now.tone.kind !== next.tone.kind) isChanged.set(true);
      const given = untrack(() => local.value);
      if (given === undefined) own.set(next);
      else if (typeof given === "function" && "set" in given) given.set(next);
      local.onChange?.(next);
    },
    end: () => local.onChangeEnd?.(untrack(light)),
    get retry() {
      return local.onRetry;
    },
  };
  const parts = () =>
    local.children !== undefined ? (
      local.children
    ) : (
      <>
        <LightPadHeader />
        <LightPadModes />
        <LightPadField />
        <LightPadPresets />
        <LightPadBrightness />
      </>
    );
  return (
    <div
      {...rest}
      role="group"
      aria-label={local["aria-label"] ?? local.label}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-changed={isChanged() ? "true" : undefined}
      data-face={face()}
      data-kind={kind()}
      data-slot="light-pad"
      style={toneColors(light().tone)}
    >
      <Provider token={LightPadContext} value={{ pad }}>
        {parts()}
      </Provider>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LightPad Header
 * -----------------------------------------------------------------------------------------------*/
interface LightPadHeaderProps extends DivProps {
  /** At the end of the row: other lamps, a switch. */
  children?: Content;
}

const LightPadHeader = (props: LightPadHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const pad = usePad();
  const words = (): string => (pad.isUnanswered() ? pad.labels().unanswered : pad.name());
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.header, local.class)} data-slot="light-pad-header">
      <div class={SLOTS.text()}>
        <div class={SLOTS.label()} data-slot="light-pad-label">
          {pad.label()}
        </div>
        <div class={SLOTS.status()} data-slot="light-pad-status">
          <StatusLine words={words()} isInstant={pad.isHeld()} />
          {pad.isUnanswered() && pad.retry ? (
            <button type="button" class={SLOTS.retry()} data-slot="light-pad-retry" onClick={() => pad.retry?.()}>
              {pad.labels().retry}
            </button>
          ) : null}
        </div>
        <span role="status" class={SLOTS.live()}>
          {pad.isUnanswered() ? `${pad.label() ?? ""} ${pad.labels().unanswered}`.trim() : ""}
        </span>
      </div>
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LightPad Modes
 * -----------------------------------------------------------------------------------------------*/
interface LightPadModesProps {
  class?: string;
}

const LightPadModes = (props: LightPadModesProps): JSX.Element => {
  const pad = usePad();
  return (
    <SegmentRoot
      aria-label={pad.labels().modes}
      class={composeSlotClassName(SLOTS.modes, props.class)}
      isDisabled={pad.isDisabled()}
      selectedKey={pad.kind()}
      onSelectionChange={(key) => {
        const now = untrack(pad.light);
        if (key === now.tone.kind) return;
        tick(6);
        pad.put({ ...now, tone: toneAs(key as LightKind, now.tone, untrack(pad.range)) });
        pad.end();
      }}
    >
      {KINDS.map((kind) => (
        <SegmentItem id={kind} class={SLOTS.mode()} isDisabled={!pad.modes().includes(kind)}>
          {pad.labels()[kind]}
        </SegmentItem>
      ))}
    </SegmentRoot>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LightPad Field
 * -----------------------------------------------------------------------------------------------*/
interface LightPadFieldProps {
  class?: string;
}

/** A place on the field, 0 to 360 and 0 to 1, as the color the area moves around. */
const spot = (across: number, up: number): string => `hsb(${Math.min(LAST, across)}, ${up * 100}%, 100%)`;
const hueSpot = (color: string): string => {
  const [hue, saturation] = hueOf(color);
  return spot((hue - HUE_START + 360) % 360, saturation);
};
const colorAt = (color: Color): string => lightColor(Math.min(LAST, color.getChannelValue("hue")) + HUE_START, color.getChannelValue("saturation") / 100);

const LightPadField = (props: LightPadFieldProps): JSX.Element => {
  const pad = usePad();
  const { locale } = useLocale();
  const tone = (): LightTone => pad.light().tone;
  const spots = (): string[] => {
    const now = tone();
    if (now.kind === "gradient") return now.colors.map(hueSpot);
    const one = now.kind === "white" ? spot(kelvinShare(now.kelvin, pad.range()) * 360, 0.5) : hueSpot(now.color);
    return [one, one, one];
  };
  const paint = (index: number): string => {
    const colors = toneRgb(tone());
    return hexOf(colors[colors.length > 1 ? index : 0]!);
  };
  const dot = (index: number) => ({ "--color-area-thumb-color": paint(index), backgroundColor: paint(index) });
  let isKey = false;

  /** A white tone from the hue the area came up with. */
  const whiteAt = (hue: number, now: number): number => {
    const range = untrack(pad.range);
    const from = kelvinShare(now, range);
    if (isKey) {
      const way = hue - from * 360;
      return Math.round(kelvinAt(from + Math.sign(way) * (Math.abs(way) > 5 ? FAR_KEY : KEY), range));
    }
    const share = hue / 360;
    for (const { tone } of untrack(pad.presets)) {
      if (tone.kind !== "white" || tone.kelvin <= range[0] || tone.kelvin >= range[1] || Math.abs(kelvinShare(tone.kelvin, range) - share) > CATCH) continue;
      if (tone.kelvin !== now) tick(6);
      return tone.kelvin;
    }
    return Math.round(kelvinAt(share, range));
  };
  const change = (colors: Color[], index: number): void => {
    const now = untrack(pad.light);
    const color = colors[index]!;
    pad.hold(!isKey);
    let next: LightTone;
    if (now.tone.kind === "white") next = { kind: "white", kelvin: whiteAt(color.getChannelValue("hue"), now.tone.kelvin) };
    else if (now.tone.kind === "color") next = { kind: "color", color: colorAt(color) };
    else {
      const [a, b, c] = now.tone.colors;
      const moved = colorAt(color);
      next = { kind: "gradient", colors: [index === 0 ? moved : a, index === 1 ? moved : b, index === 2 ? moved : c] };
    }
    if (!isSameTone(next, now.tone)) pad.put({ ...now, tone: next });
  };
  const spoken = (color: Color): string => {
    const now = untrack(tone);
    if (now.kind === "white") return pad.labels().kelvin(Math.round(kelvinAt(color.getChannelValue("hue") / 360, pad.range()) / 50) * 50);
    const strength = (color.getChannelValue("saturation") / 100).toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
    return `${parseColor(hexOf(toneRgb({ kind: "color", color: colorAt(color) })[0]!)).getColorName(locale)}, ${strength}`;
  };
  /** The whites of the scale: straight lines in 1 / K between the tones that are known. */
  const whites = (): string => {
    const range = pad.range();
    const stops = [range[0], ...[2200, 2700, 4000, 6500].filter((kelvin) => kelvin > range[0] && kelvin < range[1]), range[1]];
    return stops
      .map(
        (kelvin) => `${hexOf(kelvinRgb(kelvin))} calc(var(--light-pad-edge) + (100% - 2 * var(--light-pad-edge)) * ${kelvinShare(kelvin, range).toFixed(4)})`,
      )
      .join(", ");
  };
  const area = () => (
    <ColorAreaRoot
      aria-label={pad.labels().light}
      axis={tone().kind === "white" ? "x" : undefined}
      class={composeSlotClassName(SLOTS.field, props.class)}
      colorSpace="hsb"
      isDisabled={pad.isDisabled()}
      soloIndex={pad.kind() === "gradient" ? undefined : 1}
      style={() => ({ background: "none", "--light-pad-whites": whites() })}
      values={spots}
      valueText={spoken}
      xChannel="hue"
      yChannel="saturation"
      onValuesChange={change}
      onValuesChangeEnd={() => {
        pad.hold(false);
        pad.end();
      }}
    >
      <div aria-hidden="true" class={SLOTS.whites()} data-slot="light-pad-whites" />
      <div aria-hidden="true" class={SLOTS.hues()} data-slot="light-pad-hues" />
      <ColorAreaLine />
      <ColorAreaThumb class={SLOTS.dot()} index={0} style={() => dot(0)}>
        <span class={SLOTS.veil()} />
      </ColorAreaThumb>
      <ColorAreaThumb class={SLOTS.dot()} index={1} style={() => dot(1)}>
        <span class={SLOTS.veil()} />
      </ColorAreaThumb>
      <ColorAreaThumb class={SLOTS.dot()} index={2} style={() => dot(2)}>
        <span class={SLOTS.veil()} />
      </ColorAreaThumb>
    </ColorAreaRoot>
  );
  // Before the area hears of it: what comes next is a key, or a finger.
  return (
    <div
      class={SLOTS.frame()}
      onKeyDownCapture={() => {
        isKey = true;
      }}
      onPointerDownCapture={() => {
        isKey = false;
      }}
    >
      {area()}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LightPad Presets
 * -----------------------------------------------------------------------------------------------*/
interface LightPadPresetsProps {
  class?: string;
}

/** The picker knows its items by a color. A ready light is a number here: two gradients may share a color. */
const keyOf = (index: number): string => `#0000${(index + 1).toString(16).padStart(2, "0")}`;

const PresetRow = (props: { kind: LightKind; class?: string }): JSX.Element => {
  const pad = usePad();
  const ready = untrack(() => {
    const [warm, cool] = pad.range();
    return pad.presets().flatMap((preset, index) => {
      const { tone } = preset;
      return tone.kind === props.kind && (tone.kind !== "white" || (tone.kelvin >= warm && tone.kelvin <= cool)) ? [{ ...preset, index }] : [];
    });
  });
  const chosen = (): string => {
    const { tone } = pad.light();
    const found = ready.find((preset) => isSameTone(preset.tone, tone));
    return found ? keyOf(found.index) : "#00000000";
  };
  return (
    <ColorSwatchPickerRoot
      aria-label={pad.labels().presets}
      class={composeSlotClassName(SLOTS.presets, props.class)}
      // The function, not its result: the picker reads a plain color once.
      value={chosen}
      onChange={(color) => {
        const preset = untrack(pad.presets)[color.toFormat("rgb").getChannelValue("blue") - 1];
        if (!preset) return;
        tick(8);
        pad.put({ ...untrack(pad.light), tone: preset.tone });
        pad.end();
      }}
    >
      {ready.map((preset, place) => (
        <ColorSwatchPickerItem class={SLOTS.preset()} color={keyOf(preset.index)} isDisabled={pad.isDisabled()} textValue={preset.name}>
          <ColorSwatchPickerSwatch
            class={SLOTS.swatch()}
            colorName={preset.name}
            style={{ "--light-pad-swatch": toneCss(preset.tone), "--at": String(place) }}
          />
        </ColorSwatchPickerItem>
      ))}
    </ColorSwatchPickerRoot>
  );
};

const LightPadPresets = (props: LightPadPresetsProps): JSX.Element => {
  const pad = usePad();
  return (
    <>
      {pad.kind() === "white" ? (
        <PresetRow kind="white" class={props.class} />
      ) : pad.kind() === "color" ? (
        <PresetRow kind="color" class={props.class} />
      ) : (
        <PresetRow kind="gradient" class={props.class} />
      )}
    </>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LightPad Brightness
 * -----------------------------------------------------------------------------------------------*/
interface LightPadBrightnessProps {
  class?: string;
}

const PERCENT: Intl.NumberFormatOptions = { style: "percent" };

const LightPadBrightness = (props: LightPadBrightnessProps): JSX.Element => {
  const pad = usePad();
  return (
    <>
      {pad.light().brightness === undefined ? null : (
        <CellSliderRoot
          class={composeSlotClassName(SLOTS.brightness, props.class)}
          formatOptions={PERCENT}
          isDisabled={pad.isDisabled()}
          label={pad.labels().brightness}
          maxValue={1}
          minValue={0}
          step={0.01}
          value={pad.light().brightness}
          onChange={(brightness) => pad.put({ ...untrack(pad.light), brightness })}
          onChangeEnd={() => pad.end()}
        />
      )}
    </>
  );
};

export { LightPadBrightness, LightPadField, LightPadHeader, LightPadModes, LightPadPresets, LightPadRoot };
export type { LightPadBrightnessProps, LightPadFieldProps, LightPadHeaderProps, LightPadLabels, LightPadModesProps, LightPadPresetsProps, LightPadRootProps };
