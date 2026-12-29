import { Icon } from "@rivetjs/kit/icon";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";
import { Ticket, TicketCheck } from "lucide";

import cover from "../../../_assets/cover-neon.jpg";

export const head = { title: "SlideToConfirm: Custom Label" };

// #region demo
const buy = () => new Promise((resolve) => setTimeout(resolve, 900));

export function CustomLabel() {
  return (
    <SlideToConfirm
      class="max-w-sm"
      label="Slide to pay $48"
      hintIcon={null}
      icon={<Icon icon={Ticket} />}
      doneIcon={<Icon icon={TicketCheck} />}
      onConfirm={buy}
    >
      <SlideToConfirm.Content>
        <SlideToConfirm.Label class="font-normal">
          Slide to pay <b>$48</b>
        </SlideToConfirm.Label>
        <SlideToConfirm.Action>
          <span class="flex items-center gap-2">
            <img src={cover} alt="" class="size-8 rounded-full object-cover" />
            Two tickets
          </span>
        </SlideToConfirm.Action>
        <SlideToConfirm.Thumb />
      </SlideToConfirm.Content>
      <SlideToConfirm.Result>
        See you on <b>Friday</b>
      </SlideToConfirm.Result>
    </SlideToConfirm>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomLabel />
    </div>
  );
}
