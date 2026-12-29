import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { TextField } from "@rivetjs/ui/textfield";

export const head = { title: "Avatar: Colours from a Name" };

// #region demo
export function NewMember() {
  const name = signal("Ines Halloran");

  return (
    <div class="flex w-72 items-end gap-3">
      <Avatar>
        <Avatar.Fallback name={name()} />
      </Avatar>
      <TextField class="flex-1" value={name}>
        <Label>Name</Label>
        <Input />
      </TextField>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <NewMember />
    </div>
  );
}
