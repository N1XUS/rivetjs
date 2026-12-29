import { signal } from "@rivetjs/reactivity";
import { Lightbox, type LightboxSlide, type LightboxSlideImage } from "@rivetjs/ui/lightbox";
import avocado from "../assets/avocado.jpg?image";
import avocadoSmall from "../assets/avocado.jpg?width=192&image";
import cactus from "../assets/cactus.jpg?image";
import cactusSmall from "../assets/cactus.jpg?width=192&image";
import cherries from "../assets/cherries.jpg?image";
import cherriesSmall from "../assets/cherries.jpg?width=192&image";
import robot from "../assets/robot-face.jpg?image";
import robotSmall from "../assets/robot-face.jpg?width=192&image";

export const head = { title: "Lightbox: Basic" };

const slides: LightboxSlide[] = [
  { ...robot, thumbnail: robotSmall.src, alt: "Knitted robot head", title: "Robot", description: "A knitted domestic robot, front view." },
  { ...avocado, thumbnail: avocadoSmall.src, alt: "Avocado half on pink", title: "Avocado", description: "One avocado half on a pastel background." },
  { ...cherries, thumbnail: cherriesSmall.src, alt: "Two cherries on mint", title: "Cherries" },
  { ...cactus, thumbnail: cactusSmall.src, alt: "Cactus in a terracotta pot", title: "Cactus" },
];

// #region demo
export default function LightboxBasic() {
  const open = signal(false);
  const index = signal(0);
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <div class="w-96">
        <div class="grid grid-cols-4 gap-2">
          {slides.map((slide, i) => (
            <button
              id={`thumb-${i}`}
              type="button"
              class="overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-focus"
              aria-label={`Open ${(slide as LightboxSlideImage).alt}`}
              onClick={() => {
                index.set(i);
                open.set(true);
              }}
            >
              <img src={slide.thumbnail} alt="" class="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
        <Lightbox isOpen={open} index={index} slides={slides} aria-label="Photos" />
      </div>
    </div>
  );
}
// #endregion
