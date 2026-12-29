import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { Card } from "@rivetjs/ui/card";
import { ScrubChart } from "@rivetjs/ui/scrub-chart";

export const head = { title: "ScrubChart: Languages" };

// #region demo
const VALUES = [31.2, 31.6, 30.9, 31.4, 32.8, 33.1, 32.6, 33.9, 35.2, 34.1, 34.6, 35.8, 36.4, 35.9, 37.2];
const DATA = VALUES.map((value, day) => ({ label: `2026-06-${String(day + 1).padStart(2, "0")}`, value }));
const dates = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", timeZone: "UTC" });

export function Languages() {
  return (
    <Card class="w-full max-w-md" dir="rtl" lang="ar">
      <I18nProvider locale="ar-EG">
        <ScrubChart aria-label="السعر في يونيو" data={DATA} formatLabel={(date) => dates.format(new Date(date))} />
      </I18nProvider>
    </Card>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}
