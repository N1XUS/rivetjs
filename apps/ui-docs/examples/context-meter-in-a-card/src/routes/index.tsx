import { Card } from "@rivetjs/ui/card";
import { ContextMeter } from "@rivetjs/ui/context-meter";

export const head = { title: "ContextMeter: In a card" };

// #region demo
function InACard() {
  return (
    <ContextMeter
      parts={[
        { id: "photos", name: "Photos", tokens: 84, color: "var(--success)" },
        { id: "mail", name: "Mail", tokens: 21 },
        { id: "backups", name: "Backups", tokens: 12 },
      ]}
      limit={200}
      formatTokens={(value) => `${value} GB`}
      labels={{ title: "Storage" }}
    >
      <Card class="w-full max-w-sm">
        <ContextMeter.Header />
        <ContextMeter.Bar />
        <ContextMeter.List />
      </Card>
    </ContextMeter>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <InACard />
    </div>
  );
}
