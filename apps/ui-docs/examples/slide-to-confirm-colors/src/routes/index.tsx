import { Icon } from "@rivetjs/kit/icon";
import { SlideToConfirm } from "@rivetjs/ui/slide-to-confirm";
import { Phone, Send, Trash2 } from "lucide";

export const head = { title: "SlideToConfirm: Colours and icons" };

// #region demo
const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 900));

export function Colors() {
  return (
    <div class="flex w-full max-w-sm flex-col gap-3">
      <SlideToConfirm color="default" label="Slide to start" labels={{ action: "Start", done: "Started" }} onConfirm={wait} />
      <SlideToConfirm icon={<Icon icon={Send} />} label="Slide to send" labels={{ action: "Send", done: "Sent" }} onConfirm={wait} />
      <SlideToConfirm color="success" icon={<Icon icon={Phone} />} label="Slide to answer" labels={{ action: "Answer", done: "Connected" }} onConfirm={wait} />
      <SlideToConfirm color="danger" icon={<Icon icon={Trash2} />} label="Slide to delete" labels={{ action: "Delete", done: "Deleted" }} onConfirm={wait} />
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Colors />
    </div>
  );
}
