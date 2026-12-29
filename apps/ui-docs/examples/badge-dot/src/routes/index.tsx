// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/badge/dot.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import { Badge } from "@rivetjs/ui/badge";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";

export const head = { title: "Badge: Dot Badge" };

// #region demo
const AVATAR_URL = marthaPhoto.src;

export function BadgeDot() {
  const colors = ["accent", "success", "warning", "danger"] as const;

  return (
    <div class="flex items-center gap-6">
      {colors.map((color) => (
        <Badge.Anchor>
          <Avatar>
            <Avatar.Image src={AVATAR_URL} />
            <Avatar.Fallback name="Martha Kelly" />
          </Avatar>
          <Badge color={color} placement="bottom-right" size="sm" />
        </Badge.Anchor>
      ))}
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <BadgeDot />
    </div>
  );
}
