import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { resumedId } from "@rivetjs/cdk/id";
import type { WateringSettings, WateringZone } from "@rivetjs/cdk/watering";
import { untrack } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useWatering } from "./context.ts";
import { AllSettings, ZoneSettings } from "./setting-pages.tsx";
import { ALL } from "./settings-view.ts";
import { SLOTS } from "./slots.ts";

/** The open settings, for a function as children of `WateringZones.Settings`. */
export interface WateringZonesSettingsState {
  /** Whose settings are open. They stay while they close. `undefined`: they were never open. */
  page: () => "all" | "zone" | undefined;
  /** The zone they belong to, if it is one. */
  zone: () => WateringZone | undefined;
  /** Season, pauses and the pump of tonight. */
  settings: () => WateringSettings;
  /** Whether minutes cannot be changed now. */
  isLocked: () => boolean;
  /** Changes the zone whose settings are open. */
  change: (to: Partial<WateringZone>, isDone?: boolean) => void;
  /** Changes season, pauses or the pump. */
  adjust: (to: Partial<WateringSettings>, isDone?: boolean) => void;
  /** Closes the settings, so that the map is there again. */
  close: () => void;
  /** Our settings of this page. */
  defaultChildren: () => Content;
}

/** Props of `WateringZones.Settings`, the panel in place of the map. */
export interface WateringZonesSettingsProps extends ElementProps<"div"> {
  /** What stands in the panel: `Setting`s, as direct children. @default ours */
  children?: PartChildren<WateringZonesSettingsState>;
}

/** Season, pauses and pump, or minutes, portions and soaking of a zone. */
export const WateringZonesSettings = (props: WateringZonesSettingsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { formats, pageZone, settingsRef, settingsView, watering, words } =
    useWatering("WateringZones.Settings");
  const { page } = settingsView;
  /** Our own content, unless the app wrote some. */
  const ours = (): Content => <>{page() === ALL ? <AllSettings /> : <ZoneSettings />}</>;
  const state: WateringZonesSettingsState = {
    page() {
      if (page() === null) return undefined;
      return page() === ALL ? "all" : "zone";
    },
    zone: pageZone,
    settings: watering.settings,
    isLocked: watering.isLocked,
    change(to, isDone) {
      const zone = untrack(page);
      if (zone && zone !== ALL) watering.change(zone, to, isDone);
    },
    adjust: watering.adjust,
    close: watering.close,
    defaultChildren: ours,
  };
  return (
    <div
      role="group"
      aria-label={page() === ALL ? words("settings") : (pageZone()?.name ?? words("settings"))}
      data-slot="watering-zones-settings"
      {...rest}
      ref={(element) => {
        bindRef(element, settingsRef as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.settings, local.class)}
      inert={!watering.isOpen()}
      tabIndex={-1}
    >
      <I18nProvider locale={formats.locale()}>
        {local.children === undefined ? ours() : renderChildren(local.children, state)}
      </I18nProvider>
    </div>
  );
};

/** Props of `WateringZones.Setting`: a name on the left and a control on the right. */
export interface WateringZonesSettingProps extends PartProps<"div"> {
  /** On the left, and the name of the group for a screen reader. */
  label: Content;
  /** The control, such as a stepper or a switch. */
  children?: Content;
}

/** A setting of yours, in line with ours. */
export const WateringZonesSetting = (props: WateringZonesSettingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "label"]);
  const id = resumedId();
  return (
    <div
      role="group"
      aria-labelledby={id}
      data-slot="watering-zones-setting"
      {...rest}
      class={composeSlotClassName(SLOTS.setting, local.class)}
    >
      <span class={SLOTS.settingLabel()} id={id}>
        {local.label}
      </span>
      {local.children}
    </div>
  );
};
