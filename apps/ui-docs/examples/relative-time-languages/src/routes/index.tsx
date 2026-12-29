import { signal } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import { RelativeTime } from "@rivetjs/ui/relative-time";

export const head = { title: "RelativeTime: Languages and lengths" };

// #region demo
/** This page is built ahead of time, so the demo moves its dates next to today. Your loader sends `now` instead. */
function demoClock() {
  const now = signal(Date.UTC(2026, 11, 23, 12));
  clientEffect(() => void now.set(Date.now()), { when: "visible" });
  return now;
}

const LOCALES = ["en-US", "uk", "de", "ja"];
const FORMATS = ["long", "short", "narrow"] as const;

function Languages() {
  const now = demoClock();
  const date = () => now() - 5 * 3_600_000;
  return (
    <div class="max-w-full overflow-x-auto">
      <table class="text-sm [&_td]:py-2 [&_td]:pe-3 sm:[&_td]:pe-6 [&_th]:py-2 [&_th]:pe-3 sm:[&_th]:pe-6 [&_th]:text-start [&_th]:font-normal [&_th]:text-muted">
        <thead>
          <tr>
            <th scope="col">Locale</th>
            {FORMATS.map((format) => (
              <th scope="col">{format}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {LOCALES.map((locale) => (
            <tr>
              <th scope="row">{locale}</th>
              {FORMATS.map((format) => (
                <td lang={locale}>
                  <RelativeTime date={date()} now={now()} locale={locale} format={format} hasTooltip={false} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Languages />
    </div>
  );
}
