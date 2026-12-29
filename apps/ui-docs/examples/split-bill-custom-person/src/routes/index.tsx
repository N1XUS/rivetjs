import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Chip } from "@rivetjs/ui/chip";
import { SplitBill, useSplitBill, type SplitBillPerson } from "@rivetjs/ui/split-bill";
import { House, ShoppingBasket, User } from "lucide";

export const head = { title: "SplitBill: Custom person" };

// #region demo
const people = [
  { id: "you", name: "You", icon: House },
  { id: "mia", name: "Mia", icon: ShoppingBasket, hasPaid: true },
  { id: "noor", name: "Noor", icon: User },
];
const dataOf = (person: SplitBillPerson) => people.find(({ id }) => id === person.id)!;

function HalfButton(props: { person: SplitBillPerson }) {
  const bill = useSplitBill();
  return (
    <Button size="sm" variant="tertiary" aria-label={`Half for ${props.person.name}`} onPress={() => bill.setAmount(props.person.id, 3000)}>
      Half
    </Button>
  );
}

export function Groceries() {
  return (
    <SplitBill class="max-w-sm" label="Groceries" people={people} total={6000}>
      <SplitBill.Head />
      <SplitBill.Bar>
        {(person) => (
          <span class="grid size-full place-items-center">
            <Icon icon={dataOf(person()).icon} size={20} />
          </span>
        )}
      </SplitBill.Bar>
      <SplitBill.People>
        {(person) => (
          <div class="flex items-center gap-2">
            <SplitBill.Person person={person()}>
              <SplitBill.PersonCheck />
              <SplitBill.PersonName />
              {dataOf(person()).hasPaid ? (
                <Chip size="sm" color="success">
                  Paid
                </Chip>
              ) : null}
              <SplitBill.PersonAmount />
            </SplitBill.Person>
            <HalfButton person={person()} />
          </div>
        )}
      </SplitBill.People>
    </SplitBill>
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
