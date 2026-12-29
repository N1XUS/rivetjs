import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { PaymentCard, usePaymentCard } from "@rivetjs/ui/payment-card";
import { Copy, Eye, Snowflake } from "lucide";

export const head = { title: "PaymentCard: Custom actions" };

// #region demo
const reveal = async () => ({ number: "4000001234567730", code: "204" });

function Actions() {
  const card = usePaymentCard();
  return (
    <div class="grid w-full max-w-[340px] gap-2">
      <Button id="show" class="justify-start" variant="secondary" fullWidth onPress={() => card.turn()}>
        <Icon icon={Eye} /> {card.isBack() ? "Hide the number" : "Show the number"}
      </Button>
      <Button id="copy" class="justify-start" variant="secondary" fullWidth isDisabled={card.reveal() !== "shown"} onPress={() => card.copy("number")}>
        <Icon icon={Copy} /> Copy the number
      </Button>
      <Button class="justify-start" variant="secondary" fullWidth isPending={card.isBusy()} onPress={() => card.freeze()}>
        <Icon icon={Snowflake} /> {card.isFrozen() ? "Unfreeze the card" : "Freeze the card"}
      </Button>
    </div>
  );
}

export function Groceries() {
  const isShown = signal(false);
  return (
    <PaymentCard
      label="Groceries"
      last4="7730"
      expiry="11/27"
      holder="Kai Moreno"
      onReveal={reveal}
      onRevealChange={(state) => isShown.set(state === "shown")}
      onFreezeChange={() => new Promise((resolve) => setTimeout(resolve, 600))}
    >
      <PaymentCard.Card />
      <PaymentCard.Note>{(card) => card.message() || (isShown() ? "Do not show it to anybody" : "Online and in shops")}</PaymentCard.Note>
      <Actions />
    </PaymentCard>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Groceries />
    </div>
  );
}
