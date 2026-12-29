import { signal } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { Button } from "@rivetjs/ui/button";
import { Tour } from "@rivetjs/ui/tour";
import { Heart, Play } from "lucide";

export const head = { title: "Tour: Tailwind CSS" };

// #region demo
const STEPS = [
  { target: "#play", title: "Play", text: "Or press the space bar." },
  { target: "#like", title: "Like", text: "You find it again in your own list." },
];

export function CustomStyles() {
  const isTouring = signal(false);
  return (
    <section class="grid justify-items-center gap-8">
      <div class="flex gap-3">
        <Button id="play" isIconOnly aria-label="Play">
          <Icon icon={Play} />
        </Button>
        <Button id="like" isIconOnly variant="tertiary" aria-label="Like">
          <Icon icon={Heart} />
        </Button>
      </div>
      <Button id="start" variant="tertiary" onPress={() => isTouring.set(true)}>
        Show me around
      </Button>
      <Tour steps={STEPS} isOpen={isTouring} class="w-72 rounded-lg border border-border shadow-none">
        <Tour.Step>
          <Tour.Title class="text-base" />
          <Tour.Text class="text-foreground" />
        </Tour.Step>
        <Tour.Actions>
          <Tour.Dots class="[&>i]:h-1 [&>i]:w-4 [&>i]:rounded-none" />
          <Tour.Back class="rounded-md" />
          <Tour.Next class="rounded-md" />
        </Tour.Actions>
        <Tour.Close class="rounded-md" />
      </Tour>
    </section>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomStyles />
    </div>
  );
}
