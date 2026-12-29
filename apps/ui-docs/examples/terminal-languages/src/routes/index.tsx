import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { Terminal } from "@rivetjs/ui/terminal";

export const head = { title: "Terminal: Languages" };

// #region demo
const LINES = Array.from({ length: 1240 }, (_, i) => `ok  test ${i + 1}`);

export function Languages() {
  return (
    <div class="grid w-full max-w-md gap-4">
      <I18nProvider locale="de-DE">
        <Terminal
          id="de"
          command="npm test"
          defaultExpanded
          duration={2800}
          labels={{ passed: "Tests bestanden", output: "Ausgabe", hidden: (count) => `${count} frühere Zeilen ausgeblendet` }}
          maxLines={5}
          output={LINES}
          status="passed"
          visibleLines={6}
        />
      </I18nProvider>
      <I18nProvider locale="ar-EG">
        <div dir="rtl" lang="ar">
          <Terminal
            command="npm test"
            duration={2800}
            labels={{ failed: "فشل اختبار واحد", output: "المخرجات", duration: (ms) => `${(ms / 1000).toLocaleString("ar-EG")} ث` }}
            output="no  15 March is a Sunday"
            status="failed"
          />
        </div>
      </I18nProvider>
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
