import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";
import { TransactionRow } from "@rivetjs/ui/transaction-row";
import { TrainFront } from "lucide";

export const head = { title: "TransactionRow: Custom layout" };

// #region demo
export function CustomLayout() {
  return (
    <TransactionRow.List class="w-full max-w-sm">
      <TransactionRow title="Norte Rail" description="Tomorrow, 07:40" amount={-5900} currency="EUR">
        {({ toggle }) => (
          <>
            <TransactionRow.Head>
              <TransactionRow.Thumb>
                <TransactionRow.Picture>
                  <Icon icon={TrainFront} />
                </TransactionRow.Picture>
              </TransactionRow.Thumb>
              <TransactionRow.Name>
                <span class="flex items-center gap-2">
                  <TransactionRow.Title />
                  <Chip color="accent" size="sm" variant="soft">
                    Trip
                  </Chip>
                </span>
                <TransactionRow.Description />
              </TransactionRow.Name>
              <TransactionRow.Amount />
            </TransactionRow.Head>
            <TransactionRow.Receipt>
              <TransactionRow.Detail label="Seat">Car 4, 12A</TransactionRow.Detail>
              <TransactionRow.Actions>
                <Button id="done" variant="tertiary" onPress={() => toggle(false)}>
                  Done
                </Button>
              </TransactionRow.Actions>
            </TransactionRow.Receipt>
          </>
        )}
      </TransactionRow>
    </TransactionRow.List>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomLayout />
    </div>
  );
}
