import { Icon } from "@rivetjs/kit/icon";
import { CurrencySwap } from "@rivetjs/ui/currency-swap";
import { ListBox } from "@rivetjs/ui/list-box";
import { Select } from "@rivetjs/ui/select";
import { DollarSign, Euro, JapaneseYen, PoundSterling } from "lucide";

export const head = { title: "CurrencySwap: Custom currency" };

// #region demo
/** What one euro is. Invented rates. */
const MONEY = {
  EUR: { icon: Euro, euro: 1 },
  USD: { icon: DollarSign, euro: 1.086 },
  GBP: { icon: PoundSterling, euro: 0.8412 },
  JPY: { icon: JapaneseYen, euro: 163.4 },
};
type Code = keyof typeof MONEY;

const Side = (props: { role: "pay" | "get" }) => (
  <CurrencySwap.Side role={props.role}>
    {({ currency, pick }) => (
      <>
        <CurrencySwap.SideLabel />
        <CurrencySwap.Currency>
          <CurrencySwap.Coin class="bg-accent text-accent-foreground">
            {(code) => <Icon class="size-4.5" icon={MONEY[code() as Code].icon} />}
          </CurrencySwap.Coin>
          <Select aria-label="Currency" value={currency()} onChange={(next) => pick(String(next))}>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                {Object.keys(MONEY).map((code) => (
                  <ListBox.Item id={code}>{code}</ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </CurrencySwap.Currency>
        <CurrencySwap.Amount />
      </>
    )}
  </CurrencySwap.Side>
);

export function AnyPair() {
  return (
    <CurrencySwap
      class="max-w-sm"
      defaultValue={{ from: "EUR", to: "USD", amount: 25000 }}
      rate={(from, to) => MONEY[to as Code].euro / MONEY[from as Code].euro}
    >
      <CurrencySwap.Sides>
        <Side role="pay" />
        <CurrencySwap.Turn />
        <Side role="get" />
      </CurrencySwap.Sides>
      <CurrencySwap.Rate />
    </CurrencySwap>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <AnyPair />
    </div>
  );
}
