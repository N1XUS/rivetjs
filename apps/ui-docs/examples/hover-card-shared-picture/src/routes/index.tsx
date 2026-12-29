// HoverCard demo: a picture that is in the text and on the card.
import { Button } from "@rivetjs/ui/button";
import { HoverCard } from "@rivetjs/ui/hover-card";
import portrait from "../assets/avatar-person-5.jpg?image";

export const head = { title: "HoverCard: Shared Picture" };

// #region demo
export function SharedPicture() {
  return (
    <p id="hc-shared" class="max-w-sm text-base leading-7">
      The new pump has been running since Monday.{" "}
      <HoverCard closeDelay={200} openDelay={200}>
        <HoverCard.Trigger class="items-center gap-1.5 align-bottom font-medium">
          <img alt="" class="size-5 rounded-full object-cover" data-shared="portrait" height={20} src={portrait.src} width={20} />
          Kim Duarte
        </HoverCard.Trigger>
        <HoverCard.Content aria-label="Kim Duarte" class="w-65" placement="bottom start">
          <div class="flex items-center gap-3">
            <img alt="" class="size-14 rounded-full object-cover" data-shared="portrait" height={56} src={portrait.src} width={56} />
            <div class="flex flex-col">
              <span class="font-medium">Kim Duarte</span>
              <span class="text-muted">Pumps and irrigation</span>
            </div>
          </div>
          <p class="mt-3">12 visits this season, next one on Friday.</p>
          <Button class="mt-3 w-full" variant="secondary">
            Write to Kim
          </Button>
        </HoverCard.Content>
      </HoverCard>{" "}
      checked it twice and left the old one in the shed.
    </p>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6 pt-16">
      <SharedPicture />
    </div>
  );
}
