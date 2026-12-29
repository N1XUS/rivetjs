import { Icon } from "@rivetjs/kit/icon";
import { MorphButton } from "@rivetjs/ui/morph-button";
import { CreditCard, Lock, PartyPopper } from "lucide";

export const head = { title: "MorphButton: Custom Label and Icons" };

// #region demo
export function Pay() {
  let tries = 0;
  // Stands for your request. The first one fails.
  const pay = () => new Promise((resolve, reject) => setTimeout(() => (tries++ ? resolve(undefined) : reject(new Error("declined"))), 1200));

  return (
    <MorphButton
      id="pay"
      icon={<Icon icon={Lock} />}
      retryIcon={<Icon icon={CreditCard} />}
      doneIcon={<Icon icon={PartyPopper} />}
      labels={{ pending: "Paying", done: "Paid" }}
      error="Your card was declined."
      renderError={(button) => (
        <>
          {button.error()}{" "}
          <a class="underline" href="#cards">
            Use another card
          </a>
        </>
      )}
      onPress={pay}
    >
      Pay <b class="font-bold tabular-nums">$24.00</b>
    </MorphButton>
  );
}
// #endregion

export default () => (
  <main class="flex min-h-screen items-center justify-center p-4">
    <Pay />
  </main>
);
