import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { HoldFan } from "@rivetjs/ui/hold-fan";
import mia from "../assets/avatar-person-1.jpg?image";
import leo from "../assets/avatar-person-3.jpg?image";
import ann from "../assets/avatar-person-5.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "HoldFan: Custom Action" };

// #region demo
const PEOPLE = [
  { name: "Mia", face: mia.src },
  { name: "Leo", face: leo.src },
  { name: "Ann", face: ann.src },
];

export function SendTo() {
  const said = signal("Hold the photo");
  return (
    <div class="grid justify-items-center gap-4">
      <HoldFan onOpenChange={(isOpen) => said.set(isOpen ? "To whom?" : "Hold the photo")}>
        <HoldFan.Trigger id="photo" aria-label="Photo of the sea" class="rounded-3xl">
          <img src={tide.src} alt="" class="size-48 rounded-3xl object-cover" />
        </HoldFan.Trigger>
        <HoldFan.Menu aria-label="Send to">
          <For each={PEOPLE} by={(person) => person.name}>
            {(person) => (
              <HoldFan.Item
                class="ring-2 ring-background"
                icon={<img src={person().face} alt="" class="size-full rounded-full object-cover" />}
                onAction={() => said.set(`Sent to ${person().name}`)}
              >
                {person().name}
              </HoldFan.Item>
            )}
          </For>
        </HoldFan.Menu>
      </HoldFan>
      <p id="said" role="status" class="text-sm text-muted">
        {said()}
      </p>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <SendTo />
    </div>
  );
}
