// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/tag-group/with-prefix.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { Globe, Newspaper, Rocket, ShoppingBag } from "lucide";
import { Avatar } from "@rivetjs/ui/avatar";
import { Description } from "@rivetjs/ui/description";
import { Label } from "@rivetjs/ui/label";
import { Tag } from "@rivetjs/ui/tag";
import { TagGroup } from "@rivetjs/ui/tag-group";
import nadiaPhoto from "../assets/avatar-person-4.jpg?image";
import kenjiPhoto from "../assets/avatar-person-5.jpg?image";

export const head = { title: "TagGroup: With Prefix" };

// #region demo
export function TagGroupWithPrefix() {
  return (
    <div class="flex flex-col gap-8">
      <TagGroup selectionMode="single">
        <Label>With icons</Label>
        <TagGroup.List>
          <Tag textValue="News">
            <Icon icon={Newspaper} size={16} />
            News
          </Tag>
          <Tag textValue="Travel">
            <Icon icon={Globe} size={16} />
            Travel
          </Tag>
          <Tag textValue="Gaming">
            <Icon icon={Rocket} size={16} />
            Gaming
          </Tag>
          <Tag textValue="Shopping">
            <Icon icon={ShoppingBag} size={16} />
            Shopping
          </Tag>
        </TagGroup.List>
        <Description>Tags with icons</Description>
      </TagGroup>

      <TagGroup selectionMode="single">
        <Label>With avatars</Label>
        <TagGroup.List>
          <Tag textValue="F Fred">
            <Avatar class="size-4">
              <Avatar.Fallback name="Fred" />
            </Avatar>
            Fred
          </Tag>
          <Tag textValue="K Kenji">
            <Avatar class="size-4">
              <Avatar.Image src={kenjiPhoto.src} />
              <Avatar.Fallback name="Kenji" />
            </Avatar>
            Kenji
          </Tag>
          <Tag textValue="N Nadia">
            <Avatar class="size-4">
              <Avatar.Image src={nadiaPhoto.src} />
              <Avatar.Fallback name="Nadia" />
            </Avatar>
            Nadia
          </Tag>
        </TagGroup.List>
        <Description>Tags with avatars</Description>
      </TagGroup>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <TagGroupWithPrefix />
    </div>
  );
}
