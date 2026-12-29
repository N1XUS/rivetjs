import type { WateringZone } from "@rivetjs/cdk/watering";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { NumberStepperRoot } from "../number-stepper/number-stepper.tsx";
import { useWatering } from "./context.ts";
import { SLOTS } from "./slots.ts";

const MINUTES: Intl.NumberFormatOptions = { style: "unit", unit: "minute" };

/** Season, pause between zones and rest of the pump. */
export const AllSettings = (): JSX.Element => {
  const { limit, watering, words } = useWatering("WateringZones.Settings");
  const { adjust, isLocked, settings } = watering;
  /** Changes how long the pump rests, if there still is one. */
  const changeRest = (rest: number): void => {
    const { pump } = untrack(settings);
    if (pump) adjust({ pump: { ...pump, rest } });
  };
  return (
    <>
      <Row label={words("season")}>
        <NumberStepperRoot
          aria-label={words("season")}
          size="lg"
          formatOptions={{ style: "percent" }}
          isDisabled={isLocked()}
          maxValue={limit("season")[1]}
          minValue={limit("season")[0]}
          step={0.1}
          value={settings().season}
          valueLabel={() => undefined}
          onChange={(season: number) => adjust({ season })}
        />
      </Row>
      <Row label={words("gap")}>
        <NumberStepperRoot
          aria-label={words("gap")}
          size="lg"
          formatOptions={MINUTES}
          maxValue={limit("gap")[1]}
          minValue={limit("gap")[0]}
          value={settings().gap}
          valueLabel={(gap: number) => (gap ? undefined : words("noGap"))}
          onChange={(gap: number) => adjust({ gap })}
        />
      </Row>
      {settings().pump !== undefined ? (
        <Row label={words("rest")}>
          <NumberStepperRoot
            aria-label={words("rest")}
            size="lg"
            formatOptions={MINUTES}
            maxValue={limit("rest")[1]}
            minValue={limit("rest")[0]}
            value={settings().pump?.rest ?? 1}
            valueLabel={() => undefined}
            onChange={(rest: number) => changeRest(rest)}
          />
        </Row>
      ) : null}
    </>
  );
};

/** Minutes of one zone, how many of them at a time, and how long water sinks in between. Nothing while no zone is open. */
export const ZoneSettings = (): JSX.Element => {
  const { limit, most, pageZone, settingsView, watering, words } = useWatering("WateringZones.Settings");
  const { isLocked } = watering;
  /** Minutes before the season. A zone that goes while its settings close has none. */
  const minutes = (): number => pageZone()?.minutes ?? 0;
  /** Changes the zone whose settings are written. */
  const change = (to: Partial<WateringZone>): void => {
    const zone = untrack(settingsView.page);
    if (zone) watering.change(zone, to);
  };
  return (
    <>
      {pageZone() ? (
        <>
          <Row label={pageZone()?.name}>
            <NumberStepperRoot
              aria-label={words("minutes")(pageZone()?.name ?? "")}
              size="lg"
              formatOptions={MINUTES}
              isDisabled={isLocked()}
              maxValue={most()}
              minValue={0}
              value={minutes()}
              valueLabel={(value: number) => (value ? undefined : words("off"))}
              onChange={(value: number) => change({ minutes: value })}
            />
          </Row>
          <Row label={words("portion")}>
            <NumberStepperRoot
              aria-label={words("portion")}
              size="lg"
              formatOptions={MINUTES}
              isDisabled={isLocked() || minutes() < 2}
              maxValue={Math.max(1, minutes())}
              minValue={1}
              value={portionOf(pageZone())}
              valueLabel={(value: number) =>
                value >= Math.max(1, untrack(minutes)) ? words("allAtOnce") : undefined
              }
              onChange={(value: number) => change({ portion: value >= untrack(minutes) ? undefined : value })}
            />
          </Row>
          <Row label={words("soak")}>
            <NumberStepperRoot
              aria-label={words("soak")}
              size="lg"
              formatOptions={MINUTES}
              isDisabled={isLocked() || portionOf(pageZone()) >= minutes()}
              maxValue={limit("soak")[1]}
              minValue={limit("soak")[0]}
              value={pageZone()?.soak ?? 10}
              valueLabel={() => undefined}
              onChange={(soak: number) => change({ soak })}
            />
          </Row>
        </>
      ) : null}
    </>
  );
};

/** One of our settings. The stepper says its name itself. */
const Row = (props: {
  /** What stands on the left, only seen. */
  label: Content;
  /** The control on the right side. */
  children: Content;
}): JSX.Element => (
  <div class={SLOTS.setting()}>
    <span aria-hidden="true" class={SLOTS.settingLabel()}>
      {props.label}
    </span>
    {props.children}
  </div>
);

/** Minutes at a time: all of them, when nothing smaller is set. */
const portionOf = (zone: WateringZone | undefined): number => {
  const all = Math.max(1, zone?.minutes ?? 1);
  return zone?.portion && zone.portion < all ? zone.portion : all;
};
