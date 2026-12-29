import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { Checkpoint } from "@rivetjs/ui/checkpoint";

export const head = { title: "Checkpoint: Languages" };

// #region demo
export function German() {
  return (
    <I18nProvider locale="de-DE">
      <Checkpoint
        class="max-w-md"
        count={3}
        labels={{
          saved: (time) => `Gespeichert um ${time}`,
          aside: (count) => `${count} Nachrichten beiseitegelegt`,
          goBack: "Hierher zurück",
          bringBack: "Zurückholen",
        }}
        time={new Date("2027-03-15T14:02:00Z")}
        timeZone="UTC"
      />
    </I18nProvider>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <German />
    </div>
  );
}
