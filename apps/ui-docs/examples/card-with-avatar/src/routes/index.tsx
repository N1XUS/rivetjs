// Port of HeroUI v3.2.6 `apps/docs/src/demos/en/card/with-avatar.tsx` (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Avatar } from "@rivetjs/ui/avatar";
import { Card } from "@rivetjs/ui/card";
import marthaPhoto from "../assets/avatar-person-1.jpg?image";
import omarPhoto from "../assets/avatar-person-3.jpg?image";
import cactusImage from "../assets/cactus.jpg?image";
import personYellowImage from "../assets/person-yellow.jpg?image";

export const head = { title: "Card: With Avatar" };

// #region demo
export function WithAvatar() {
  return (
    <div class="flex flex-wrap gap-4">
      <Card class="w-[200px] gap-2">
        <img
          alt="A small cactus in a clay pot"
          class="pointer-events-none aspect-square w-14 rounded-2xl object-cover select-none"
          loading="lazy"
          src={cactusImage.src}
        />
        <Card.Header>
          <Card.Title>Cactus swap</Card.Title>
          <Card.Description>148 members</Card.Description>
        </Card.Header>
        <Card.Footer class="flex gap-2">
          <Avatar aria-label="Martha" class="size-5">
            <Avatar.Image alt="Martha" src={marthaPhoto.src} />
            <Avatar.Fallback class="text-xs">M</Avatar.Fallback>
          </Avatar>
          <span class="text-xs">By Martha</span>
        </Card.Footer>
      </Card>

      <Card class="w-[200px] gap-2">
        <img
          alt="A woman in a yellow hoodie"
          class="pointer-events-none aspect-square w-14 rounded-2xl object-cover select-none"
          loading="lazy"
          src={personYellowImage.src}
        />
        <Card.Header>
          <Card.Title>Portrait club</Card.Title>
          <Card.Description>362 members</Card.Description>
        </Card.Header>
        <Card.Footer class="flex gap-2">
          <Avatar aria-label="Omar" class="size-5">
            <Avatar.Image alt="Omar" src={omarPhoto.src} />
            <Avatar.Fallback class="text-xs">O</Avatar.Fallback>
          </Avatar>
          <span class="text-xs">By Omar</span>
        </Card.Footer>
      </Card>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <WithAvatar />
    </div>
  );
}
