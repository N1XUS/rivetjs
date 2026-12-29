import { signal } from "@rivetjs/reactivity";
import { CameraTile } from "@rivetjs/ui/camera-tile";

import tide from "../assets/cover-tide.jpg?image";
import pine from "../assets/cover-pine.jpg?image";

export const head = { title: "CameraTile: Languages" };

// #region demo
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 24, 13, 10);

const UKRAINIAN = {
  live: "Наживо",
  goingLive: "Вмикаємо",
  now: "Зараз",
  track: "Переглянути минуле",
  cover: "Закрити",
  uncover: "Відкрити",
  covered: (since: string | undefined) => (since ? `Закрито з ${since}` : "Закрито"),
  talk: "Утримуйте, щоб говорити",
  talking: "Говоріть",
  keepHolding: "Не відпускайте",
};
const HEBREW = {
  live: "שידור חי",
  goingLive: "מתחבר",
  now: "עכשיו",
  track: "מבט לאחור",
  cover: "כיסוי",
  uncover: "הסרת הכיסוי",
  covered: (since: string | undefined) => (since ? `מכוסה מ־${since}` : "מכוסה"),
  talk: "לחיצה ארוכה לדיבור",
  talking: "מדברים",
  keepHolding: "להמשיך ללחוץ",
};

export function Gates() {
  const [kyiv, haifa] = [signal(false), signal(false)];
  return (
    <div class="flex w-full max-w-sm flex-col gap-8">
      <CameraTile
        id="gate-uk"
        lang="uk"
        locale="uk"
        name="Хвіртка"
        now={NOW}
        timeZone="Europe/Kyiv"
        src={pine.src}
        alt="Сосни за хвірткою"
        events={[{ at: NOW - 5 * HOUR, text: "Кіт на стежці" }]}
        cover={{ value: kyiv() }}
        coveredAt={NOW}
        onCoverChange={(next) => kyiv.set(next)}
        onTalkStart={() => {}}
        labels={UKRAINIAN}
      />
      <CameraTile
        id="gate-he"
        dir="rtl"
        lang="he"
        locale="he"
        name="החוף"
        now={NOW}
        timeZone="Asia/Jerusalem"
        src={tide.src}
        alt="גלים בחוף"
        events={[{ at: NOW - 6 * HOUR, text: "מישהו על החול" }]}
        cover={{ value: haifa() }}
        coveredAt={NOW}
        onCoverChange={(next) => haifa.set(next)}
        onTalkStart={() => {}}
        labels={HEBREW}
      />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Gates />
    </div>
  );
}
