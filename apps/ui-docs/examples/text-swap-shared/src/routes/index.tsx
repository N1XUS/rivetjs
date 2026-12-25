import { sharedLetters } from "@rivetjs/cdk/text-transition";
import { computed, signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";
import { TextSwap } from "@rivetjs/ui/text-swap";

export const head = { title: "TextSwap: Shared letters" };

// #region demo
function SharedLetters() {
  const words = [signal("Listen"), signal("Silent")] as const;
  const turn = signal(0);
  const word = computed(() => words[turn() % 2]!());
  return (
    <div class="grid w-full max-w-sm gap-8">
      <p class="m-0 flex h-16 items-center justify-center text-4xl font-semibold tracking-tight">
        <TextSwap id="word" animation={sharedLetters}>
          {word()}
        </TextSwap>
      </p>
      <div class="grid grid-cols-2 gap-3">
        <TextField value={words[0]}>
          <Label>One word</Label>
          <Input maxLength={14} />
        </TextField>
        <TextField value={words[1]}>
          <Label>Another</Label>
          <Input maxLength={14} />
        </TextField>
      </div>
      <Button id="swap" variant="secondary" class="justify-self-center" onPress={() => turn.set(turn() + 1)}>
        Swap
      </Button>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <SharedLetters />
    </div>
  );
}
