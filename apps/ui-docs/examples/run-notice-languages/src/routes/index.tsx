import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { RunNotice } from "@rivetjs/ui/run-notice";

export const head = { title: "RunNotice: Languages" };

// #region demo
export function German() {
  return (
    <I18nProvider locale="de-DE">
      <div class="w-full max-w-md">
        <RunNotice
          labels={{ limit: (until) => `Limit erreicht bis ${until}`, actions: { limit: "Schnell verwenden" } }}
          reason="limit"
          timeZone="UTC"
          until={new Date("2027-03-15T14:05:00Z")}
        />
      </div>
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
