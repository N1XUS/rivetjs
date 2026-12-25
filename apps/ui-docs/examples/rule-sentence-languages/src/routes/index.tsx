import { signal } from "@rivetjs/reactivity";
import { RuleSentence, type RulePart } from "@rivetjs/ui/rule-sentence";

export const head = { title: "RuleSentence: Languages" };

// #region demo
interface Language {
  id: string;
  name: string;
  parts: readonly RulePart[];
  when: readonly string[];
  what: readonly string[];
  labels: readonly [when: string, what: string];
}
const LANGUAGES: readonly Language[] = [
  {
    id: "uk",
    name: "Вечірнє світло",
    // The lamps come before the time here.
    parts: ["Увімкнути ", { slot: "what" }, ", коли ", { slot: "when" }],
    when: ["сідає сонце", "відчиняються двері"],
    what: ["лампи у вітальні", "лампу в коридорі"],
    labels: ["Подія", "Лампи"],
  },
  {
    id: "de",
    name: "Abendlicht",
    // The verb goes to the end.
    parts: ["Wenn ", { slot: "when" }, ", soll ", { slot: "what" }, " angehen"],
    when: ["die Sonne untergeht", "die Haustür aufgeht"],
    what: ["das Licht im Flur", "das Licht im Wohnzimmer"],
    labels: ["Auslöser", "Lampen"],
  },
  {
    id: "he",
    name: "אור ערב",
    parts: ["כאשר ", { slot: "when" }, " להדליק את ", { slot: "what" }],
    when: ["השמש שוקעת", "דלת הכניסה נפתחת"],
    what: ["מנורות הסלון", "מנורת המסדרון"],
    labels: ["אירוע", "מנורות"],
  },
];

function Rule(props: { language: Language }) {
  const { id, name, parts, when, what, labels } = props.language;
  const values = signal<Record<string, string>>({ when: "0", what: "0" });
  const optionsOf = (texts: readonly string[]) => texts.map((text, i) => ({ value: String(i), text }));
  return (
    <RuleSentence
      id={`rule-${id}`}
      dir={id === "he" ? "rtl" : "ltr"}
      lang={id}
      name={name}
      parts={parts}
      slots={[
        { id: "when", label: labels[0], value: values()["when"]!, options: optionsOf(when) },
        { id: "what", label: labels[1], value: values()["what"]!, options: optionsOf(what) },
      ]}
      onChange={(slot, value) => values.update((all) => ({ ...all, [slot]: value! }))}
    />
  );
}

export function Rules() {
  return (
    <div class="flex w-full max-w-sm flex-col gap-8">
      <Rule language={LANGUAGES[0]!} />
      <Rule language={LANGUAGES[1]!} />
      <Rule language={LANGUAGES[2]!} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Rules />
    </div>
  );
}
