// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/list-box/render-function.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import { Description } from "@rivetjs/ui/description";
import { Label } from "@rivetjs/ui/label";
import { ListBox } from "@rivetjs/ui/list-box";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import larsPhoto from "../assets/avatar-person-16.jpg?image";

export const head = { title: "ListBox: Render Function" };

// #region demo
export function RenderFunction() {
  return (
    <ListBox aria-label="Users" class="w-[220px]" render={(props) => <div {...props} data-custom="true" />} selectionMode="single">
      <ListBox.Item id="1" render={(props) => <div {...props} data-custom="foo" />} textValue="Bob">
        <Avatar size="sm">
          <Avatar.Image alt="Bob" src={larsPhoto.src} />
          <Avatar.Fallback name="Bob" />
        </Avatar>
        <div class="flex flex-col">
          <Label>Bob</Label>
          <Description>bob@example.com</Description>
        </div>
        <ListBox.ItemIndicator />
      </ListBox.Item>
      <ListBox.Item id="2" render={(props) => <div {...props} data-custom="bar" />} textValue="Fred">
        <Avatar size="sm">
          <Avatar.Fallback name="Fred" />
        </Avatar>
        <div class="flex flex-col">
          <Label>Fred</Label>
          <Description>fred@example.com</Description>
        </div>
        <ListBox.ItemIndicator />
      </ListBox.Item>
      <ListBox.Item id="3" render={(props) => <div {...props} data-custom="baz" />} textValue="Martha">
        <Avatar size="sm">
          <Avatar.Image alt="Martha" src={marthaPhoto.src} />
          <Avatar.Fallback name="Martha" />
        </Avatar>
        <div class="flex flex-col">
          <Label>Martha</Label>
          <Description>martha@example.com</Description>
        </div>
        <ListBox.ItemIndicator />
      </ListBox.Item>
    </ListBox>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <RenderFunction />
    </div>
  );
}
