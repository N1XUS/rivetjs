import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { WaveTransition } from "@rivetjs/ui/wave-transition";
import mayaPhoto from "../assets/avatar-person-1.jpg?image";
import tomPhoto from "../assets/avatar-person-3.jpg?image";
import pineImage from "../assets/cover-pine.jpg?image";
import tideImage from "../assets/cover-tide.jpg?image";

export const head = { title: "WaveTransition: Exchange" };

// #region demo
const MAYA = { name: "Maya", city: "Lviv", phone: "+380 44 555 0142", place: tideImage.src, photo: mayaPhoto.src };
const TOM = { name: "Tom", city: "Oslo", phone: "+47 55 50 18 20", place: pineImage.src, photo: tomPhoto.src };
type Person = typeof MAYA;

function Phone(props: { id: string; owner: Person; other: Person; side: "start" | "end"; isActive: boolean }) {
  const { owner, other } = props;
  return (
    <WaveTransition
      id={props.id}
      class={`h-80 w-36 rounded-[28px] transition-transform duration-500 ease-out motion-reduce:transition-none sm:w-56 ${props.isActive ? (props.side === "end" ? "translate-x-1" : "-translate-x-1") : ""}`}
      isActive={props.isActive}
      origin={{ x: props.side === "end" ? 1 : 0, y: 0.4 }}
      role="group"
      aria-label={`${owner.name}’s phone`}
    >
      <WaveTransition.Content>
        <WaveTransition.From class="flex flex-col justify-end p-5 text-white">
          <img src={owner.place} alt="" />
          <div class="absolute -inset-7 -z-1 bg-linear-to-t from-black/70 to-transparent to-60%" />
          <p class="text-xl font-medium">{owner.name}</p>
          <p class="text-sm">{owner.city}</p>
        </WaveTransition.From>
        <WaveTransition.To class="flex flex-col items-center justify-center p-4 text-center">
          <Avatar class="mb-3 size-20">
            <Avatar.Image src={other.photo} alt="" />
            <Avatar.Fallback>{other.name[0]}</Avatar.Fallback>
          </Avatar>
          <p class="text-xl font-medium">{other.name}</p>
          <p class="text-xs text-muted tabular-nums sm:text-sm">{other.phone}</p>
        </WaveTransition.To>
      </WaveTransition.Content>
    </WaveTransition>
  );
}

function Exchange() {
  const isExchanged = signal(false);
  return (
    <div class="flex flex-col items-center gap-6">
      <div class="flex gap-4">
        <Phone id="phone-maya" owner={MAYA} other={TOM} side="end" isActive={isExchanged()} />
        <Phone id="phone-tom" owner={TOM} other={MAYA} side="start" isActive={isExchanged()} />
      </div>
      <Button id="exchange" onPress={() => isExchanged.set(!isExchanged())}>
        {isExchanged() ? "Send back" : "Exchange contacts"}
      </Button>
      <p id="exchange-status" class="sr-only" role="status">
        {isExchanged() ? "Maya and Tom have each other’s number." : ""}
      </p>
    </div>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Exchange />
    </div>
  );
}
