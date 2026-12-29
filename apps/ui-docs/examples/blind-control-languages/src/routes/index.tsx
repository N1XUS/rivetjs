import { BlindControl, type BlindControlLabels } from "@rivetjs/ui/blind-control";

export const head = { title: "BlindControl: Languages" };

// #region demo
const GERMAN: Partial<BlindControlLabels> = {
  open: "Offen",
  half: "Halb",
  closed: "Zu",
  level: (percent) => `${percent} offen`,
  opening: "Fährt hoch",
  closing: "Fährt herunter",
  slats: "Lamellen",
  unanswered: "Keine Antwort",
  retry: "Noch einmal",
};

export function Bedroom() {
  return <BlindControl class="max-w-sm" label="Jalousie im Schlafzimmer" labels={GERMAN} locale="de-DE" defaultValue={0.8} defaultTilt={0.5} />;
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Bedroom />
    </div>
  );
}
