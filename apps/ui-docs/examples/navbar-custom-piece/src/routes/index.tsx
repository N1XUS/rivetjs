import { Icon } from "@rivetjs/kit/icon";
import { Navbar } from "@rivetjs/ui/navbar";
import { Check, ShoppingBag } from "lucide";

export const head = { title: "Navbar: Your own content" };

// #region demo
const STEPS = ["Bag", "Delivery", "Payment"];

/** Your own part of the bar: a plain list with your own marks. */
function Steps(props: { now: number }) {
  return (
    <ol id="ncp-steps" class="flex items-center gap-5 text-sm">
      {STEPS.map((step, i) => (
        <li
          class="flex items-center gap-1.5 text-muted aria-[current]:font-medium aria-[current]:text-foreground max-sm:not-aria-[current]:hidden"
          aria-current={i === props.now ? "step" : undefined}
        >
          {i < props.now ? <Icon icon={Check} size={16} /> : null}
          {step}
        </li>
      ))}
    </ol>
  );
}

export function CheckoutBar() {
  return (
    <Navbar>
      <Navbar.Brand href="#shop">
        <Icon icon={ShoppingBag} size={20} />
        <span>Fieldnote</span>
      </Navbar.Brand>
      <Navbar.Spacer />
      <Steps now={1} />
      <Navbar.Spacer />
      <a href="#help" class="px-3 text-sm text-muted hover:text-foreground">
        Help
      </a>
    </Navbar>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="min-h-dvh">
      <CheckoutBar />
    </div>
  );
}
