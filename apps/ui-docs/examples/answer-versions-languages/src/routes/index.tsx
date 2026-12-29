import { AnswerVersions } from "@rivetjs/ui/answer-versions";

export const head = { title: "AnswerVersions: Languages" };

// #region demo
const ANSWERS = ["خذ الشقة في شارع الميناء. الإيجار نفسه وفيها مصعد.", "شارع الميناء. اطلب يوم الخامس عشر، فالدهان يحتاج أسبوعين."];

export function Arabic() {
  return (
    <div class="w-full max-w-md text-[15px] leading-6" dir="rtl" lang="ar">
      <AnswerVersions
        count={ANSWERS.length}
        labels={{ pager: "نسخ الإجابة", previous: "السابقة", next: "التالية", count: (version, count) => `${version} من ${count}` }}
      >
        {(shown) => ANSWERS[shown()]}
      </AnswerVersions>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <Arabic />
    </div>
  );
}
