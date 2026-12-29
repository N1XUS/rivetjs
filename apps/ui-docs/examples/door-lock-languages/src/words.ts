import type { DoorLockLabels } from "@rivetjs/ui/door-lock";

export const UKRAINIAN: DoorLockLabels = {
  locked: "Замкнено",
  unlocked: "Відімкнено",
  unlocking: "Відмикаємо",
  locking: "Замикаємо",
  hold: "Утримуйте, щоб відімкнути",
  confirm: "Натисніть ще раз, щоб відімкнути",
  waiting: "Чекаємо на замок",
  tap: "Торкніться, щоб замкнути",
  relock: (seconds) => `Замкнеться за ${seconds} с. Торкніться, щоб замкнути зараз`,
  unanswered: "Немає відповіді",
  stillLocked: "Двері досі замкнені",
  stillUnlocked: "Двері досі відімкнені",
  disabled: "",
  retry: "Спробувати ще раз",
};

export const HEBREW: DoorLockLabels = {
  locked: "נעול",
  unlocked: "פתוח",
  unlocking: "נפתח",
  locking: "ננעל",
  hold: "החזיקו לפתיחה",
  confirm: "לחצו שוב לפתיחה",
  waiting: "ממתינים למנעול",
  tap: "הקישו לנעילה",
  relock: (seconds) => `יינעל בעוד ${seconds} שנ׳. הקישו לנעילה עכשיו`,
  unanswered: "אין תשובה",
  stillLocked: "הדלת עדיין נעולה",
  stillUnlocked: "הדלת עדיין פתוחה",
  disabled: "",
  retry: "לנסות שוב",
};
