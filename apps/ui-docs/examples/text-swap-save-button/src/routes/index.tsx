import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import { Button } from "@rivetjs/ui/button";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { Spinner } from "@rivetjs/ui/spinner";
import { TextField } from "@rivetjs/ui/textfield";
import { TextSwap } from "@rivetjs/ui/text-swap";
import { Check } from "lucide";

export const head = { title: "TextSwap: Save button" };

// #region demo
const LABELS = { idle: "Save", saving: "Saving", saved: "Saved" };
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

function ProfileName() {
  const state = signal<keyof typeof LABELS>("idle");
  const save = async () => {
    state.set("saving");
    await pause(1200); // your request
    state.set("saved");
  };
  return (
    <div class="grid w-full max-w-xs gap-4">
      <TextField defaultValue="Olena Kovalenko" onChange={() => state.set("idle")}>
        <Label>Display name</Label>
        <Input />
      </TextField>
      <Button id="save" class="justify-self-end" isPending={state() === "saving"} onPress={save}>
        {state() === "saving" ? <Spinner size="sm" color="current" /> : state() === "saved" ? <Icon icon={Check} /> : null}
        <TextSwap animation="letters">{LABELS[state()]}</TextSwap>
      </Button>
      <span class="sr-only" role="status">
        {state() === "saved" ? "Name saved" : ""}
      </span>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <ProfileName />
    </div>
  );
}
