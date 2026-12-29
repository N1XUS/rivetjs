import { PromoCode } from "@rivetjs/ui/promo-code";

export const head = { title: "PromoCode: Tailwind CSS" };

// #region demo
export function CustomStyles() {
  return (
    <PromoCode
      class="w-full max-w-sm [--promo-code-accepted-foreground:var(--accent-soft-foreground)] [--promo-code-accepted:var(--accent-soft)] [--promo-code-background:var(--surface-secondary)]"
      defaultCode="FRIENDS"
      defaultAnswer={{ status: "waiting", reason: "FRIENDS works from $50.00." }}
      onApply={() => ({ status: "accepted", amount: 500 })}
    >
      <PromoCode.Field>
        <PromoCode.Pill>
          <PromoCode.Icon />
          <PromoCode.Invite />
          <PromoCode.Input class="font-mono" />
          <PromoCode.End>
            <PromoCode.Apply class="bg-foreground text-background">Try again</PromoCode.Apply>
            <PromoCode.Remove />
          </PromoCode.End>
        </PromoCode.Pill>
        <PromoCode.Note class="text-xs" />
      </PromoCode.Field>
      <PromoCode.Summary class="border-t border-separator pt-3">
        <PromoCode.Line amount={5200} class="text-muted">
          Four tickets
        </PromoCode.Line>
        <PromoCode.Discount class="font-semibold" />
      </PromoCode.Summary>
    </PromoCode>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
