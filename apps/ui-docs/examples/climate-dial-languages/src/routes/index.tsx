import { ClimateDial } from "@rivetjs/ui/climate-dial";
import { I18nProvider } from "@rivetjs/cdk/i18n-provider";

export const head = { title: "ClimateDial: Languages" };

// #region demo
export function Wohnzimmer() {
  return (
    <I18nProvider locale="de">
      <ClimateDial
        lang="de"
        class="max-w-sm"
        label="Temperatur im Wohnzimmer"
        defaultValue={22}
        room={19.5}
        minutesLeft={35}
        formatHour={(hour) => `${Math.floor(hour)} Uhr`}
        labels={{
          heating: "Heizt",
          cooling: "Kühlt",
          holding: "Genau richtig",
          room: (degrees) => `Raum ${degrees}`,
          goal: (degrees) => `Bis ${degrees}`,
          left: (minutes) => `Noch ${minutes} Minuten`,
          hint: "Drehen zum Ändern",
          until: (degrees, time) => `${degrees} bis ${time}`,
          then: (degrees, name) => `Dann ${degrees} ${name}`,
          unanswered: "Keine Antwort",
          retry: "Noch einmal",
        }}
      />
    </I18nProvider>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Wohnzimmer />
    </div>
  );
}
