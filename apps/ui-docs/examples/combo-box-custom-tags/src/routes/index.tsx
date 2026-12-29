import { Avatar } from "@rivetjs/ui/avatar";
import { ComboBox } from "@rivetjs/ui/combo-box";
import { Input } from "@rivetjs/ui/input";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";

export const head = { title: "ComboBox: Custom Tags" };

// #region demo
interface Person {
  id: string;
  name: string;
  photo?: string;
}

const PEOPLE: Person[] = [
  { id: "martha", name: "Martha", photo: marthaPhoto.src },
  { id: "fred", name: "Fred" },
  { id: "omar", name: "Omar", photo: omarPhoto.src },
  { id: "nadia", name: "Nadia", photo: nadiaPhoto.src },
  { id: "bo", name: "Bo" },
];

export function CustomTags() {
  return (
    <ComboBox class="w-[340px] [--selected-tags-count-width:4.5rem]" defaultValue={["martha", "fred"]} selectionMode="multiple">
      <Label>Invite to the call</Label>
      <ComboBox.InputGroup>
        <ComboBox.Tags renderCount={(count) => <ComboBox.TagsCount>{count.hidden()} more</ComboBox.TagsCount>}>
          {(tag) => (
            <ComboBox.Tag class="ps-1">
              <Avatar class="size-5" size="sm">
                <Avatar.Image src={(tag.value() as Person | null)?.photo} />
                <Avatar.Fallback name={tag.text()} />
              </Avatar>
              <ComboBox.TagText />
              <ComboBox.TagRemove />
            </ComboBox.Tag>
          )}
        </ComboBox.Tags>
        <Input placeholder="Add people" />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox items={PEOPLE}>
          {(person: Person) => (
            <ListBox.Item id={person.id} textValue={person.name}>
              {person.name}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          )}
        </ListBox>
      </ComboBox.Popover>
    </ComboBox>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <CustomTags />
    </div>
  );
}
