import { PromoCode } from "@rivetjs/ui/promo-code";
import type { PromoCodeLabels } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Languages" };

// #region demo
const labels: Partial<PromoCodeLabels> = {
  add: "Gutscheincode hinzufügen",
  placeholder: "Code",
  apply: "Code einlösen",
  remove: "Code entfernen",
  checking: "Der Code wird geprüft",
  accepted: (code, amount) => `${code} gilt, ${amount} weniger`,
  removed: "Code entfernt",
};

export function Languages() {
  return (
    <PromoCode
      class="w-full max-w-sm"
      currency="EUR"
      labels={labels}
      locale="de-DE"
      onApply={(code) =>
        code === "HERBST" ? { status: "accepted", amount: 1550 } : { status: "refused", reason: "Diesen Code gibt es nicht. Versuche HERBST." }
      }
    >
      <PromoCode.Field>
        <PromoCode.Pill>
          <PromoCode.Icon />
          <PromoCode.Invite />
          <PromoCode.Input />
          <PromoCode.End>
            <PromoCode.Apply>Einlösen</PromoCode.Apply>
            <PromoCode.Remove />
          </PromoCode.End>
        </PromoCode.Pill>
        <PromoCode.Note />
      </PromoCode.Field>
      <PromoCode.Summary>
        <PromoCode.Line amount={128900}>Zwischensumme</PromoCode.Line>
        <PromoCode.Discount />
      </PromoCode.Summary>
    </PromoCode>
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
