import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { TextArea } from "@rivetjs/ui/textarea";
import { Tour } from "@rivetjs/ui/tour";
import { CircleQuestionMark, Clock, ImagePlus, SendHorizontal } from "lucide";

export const head = { title: "Tour: One step for each question" };

// #region demo
const STEPS = [
  { target: "#to", title: "Who gets it", text: "A name, an address or a whole list." },
  { target: "#photo", title: "Add a photo", text: "Up to ten. They are made smaller for the way." },
  { target: "#later", title: "Send later", text: "Pick a time. Until then you can still change it." },
];

export function Letter() {
  const isTouring = signal(false);
  const step = signal(0);
  const ask = (about: number) => {
    step.set(about);
    isTouring.set(true);
  };
  return (
    <section class="grid w-full max-w-md gap-3">
      <header class="flex items-center justify-between">
        <h2 class="text-xl font-semibold">New letter</h2>
        <Button id="ask" variant="ghost" onPress={() => ask(0)}>
          Help
        </Button>
      </header>
      <p id="to" class="rounded-2xl bg-surface px-4 py-3 text-sm">
        <span class="text-muted">To</span> Book club, 14 people
      </p>
      <TextArea aria-label="Letter" rows={7} value="Next one is on Thursday at Mia's. Bring the last chapter and a chair." />
      <footer class="flex items-center gap-2">
        <Button id="photo" isIconOnly variant="tertiary" aria-label="Add a photo">
          <Icon icon={ImagePlus} />
        </Button>
        <Button id="later" isIconOnly variant="tertiary" aria-label="Send later">
          <Icon icon={Clock} />
        </Button>
        <Button id="ask-send" isIconOnly variant="ghost" aria-label="What is send later?" onPress={() => ask(2)}>
          <Icon icon={CircleQuestionMark} />
        </Button>
        <Button class="ms-auto">
          Send <Icon icon={SendHorizontal} />
        </Button>
      </footer>
      <Tour steps={STEPS} isOpen={isTouring} step={step} labels={{ done: "Got it", close: "Close help" }} />
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="grid min-h-dvh place-items-center p-4">
      <Letter />
    </div>
  );
}
