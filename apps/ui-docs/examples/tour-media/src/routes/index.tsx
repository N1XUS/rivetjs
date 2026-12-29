import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Checkbox } from "@rivetjs/ui/checkbox";
import { Link } from "@rivetjs/ui/link";
import { Tour, type TourStep } from "@rivetjs/ui/tour";
import { ImagePlus, UserPlus } from "lucide";

import tide from "../assets/cover-tide.jpg?image";

export const head = { title: "Tour: A Picture, a Link, a Checkbox" };

// #region demo
export function Album() {
  const isTouring = signal(false);
  const isEnough = signal(false);
  const said = signal("");
  const steps: TourStep[] = [
    {
      target: "#add",
      title: "One album for all",
      text: "Everybody adds what they took.",
      children: () => <img src={tide.src} alt="Three photos of the same evening at the sea" class="aspect-video object-cover" />,
    },
    { target: "#invite", title: "Bring friends", text: "A link is enough, no account.", children: () => <Link href="#privacy">Who can see it</Link> },
    {
      target: "#start",
      title: "That is all",
      children: () => (
        <Checkbox isSelected={isEnough} onChange={(next) => isEnough.set(next)}>
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            Do not show this again
          </Checkbox.Content>
        </Checkbox>
      ),
    },
  ];
  const onOpenChange = (isOpen: boolean) => {
    if (!isOpen) said.set(isEnough() ? "Will not be shown again" : "Will be shown next time");
  };
  return (
    <section class="grid w-full max-w-sm gap-6">
      <header class="flex items-center gap-2">
        <h2 class="flex-1 text-xl font-semibold">Summer</h2>
        <Button id="add" isIconOnly variant="tertiary" aria-label="Add photos">
          <Icon icon={ImagePlus} />
        </Button>
        <Button id="invite" isIconOnly variant="tertiary" aria-label="Invite">
          <Icon icon={UserPlus} />
        </Button>
      </header>
      <Button id="start" class="justify-self-start" onPress={() => isTouring.set(true)}>
        What is new
      </Button>
      <p id="said" role="status" class="min-h-5 text-sm text-muted">
        {said()}
      </p>
      <Tour steps={steps} isOpen={isTouring} onOpenChange={onOpenChange} />
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Album />
    </div>
  );
}
