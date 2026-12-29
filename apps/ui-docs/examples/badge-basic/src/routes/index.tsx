// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/badge/basic.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import { Badge } from "@rivetjs/ui/badge";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";

export const head = { title: "Badge: Usage" };

// #region demo
export function BadgeBasic() {
  return (
    <div class="flex items-center gap-6">
      <Badge.Anchor>
        <Avatar>
          <Avatar.Image src={marthaPhoto.src} />
          <Avatar.Fallback name="Martha Kelly" />
        </Avatar>
        <Badge color="danger" size="sm">
          5
        </Badge>
      </Badge.Anchor>

      <Badge.Anchor>
        <Avatar>
          <Avatar.Fallback name="Ines Halloran" />
        </Avatar>
        <Badge color="accent" size="sm">
          New
        </Badge>
      </Badge.Anchor>

      <Badge.Anchor>
        <Avatar>
          <Avatar.Image src={omarPhoto.src} />
          <Avatar.Fallback name="Omar Haddad" />
        </Avatar>
        <Badge color="success" placement="bottom-right" size="sm" />
      </Badge.Anchor>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <BadgeBasic />
    </div>
  );
}
