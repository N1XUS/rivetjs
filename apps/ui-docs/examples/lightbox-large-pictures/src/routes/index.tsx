import { signal } from "@rivetjs/reactivity";
import { Lightbox, LightboxCounter, type LightboxSlideImage } from "@rivetjs/ui/lightbox";
import avocado from "../assets/avocado.jpg?image";
import avocadoSmall from "../assets/avocado.jpg?width=240&image";
import cactus from "../assets/cactus.jpg?image";
import cactusSmall from "../assets/cactus.jpg?width=240&image";
import cherries from "../assets/cherries.jpg?image";
import cherriesSmall from "../assets/cherries.jpg?width=240&image";
import dune from "../assets/cover-dune.jpg?image";
import duneSmall from "../assets/cover-dune.jpg?width=240&image";
import oranges from "../assets/oranges.jpg?image";
import orangesSmall from "../assets/oranges.jpg?width=240&image";
import robot from "../assets/robot-profile.jpg?image";
import robotSmall from "../assets/robot-profile.jpg?width=240&image";

export const head = { title: "Lightbox: Small and large pictures" };

const photos: LightboxSlideImage[] = [
  { ...oranges, thumbnail: orangesSmall.src, alt: "Three orange halves" },
  { ...avocado, thumbnail: avocadoSmall.src, alt: "Avocado" },
  { ...robot, thumbnail: robotSmall.src, alt: "Robot, from the side" },
  { ...cherries, thumbnail: cherriesSmall.src, alt: "Cherries" },
  { ...cactus, thumbnail: cactusSmall.src, alt: "Cactus" },
  { ...dune, thumbnail: duneSmall.src, alt: "Dunes" },
];

// #region demo
export default function LightboxLargePictures() {
  const open = signal(false);
  const index = signal(0);
  return (
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <div class="grid w-96 grid-cols-3 gap-2">
        {photos.map((photo, i) => (
          <button
            id={`photo-${i}`}
            type="button"
            class="overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-focus"
            aria-label={`Open ${photo.alt}`}
            onClick={() => {
              index.set(i);
              open.set(true);
            }}
          >
            <img src={photo.thumbnail} alt="" class="aspect-square w-full object-cover" />
          </button>
        ))}
      </div>
      <Lightbox isOpen={open} index={index} slides={photos} aria-label="Photos">
        {() => (
          <>
            <Lightbox.Slides />
            <Lightbox.Toolbar>
              <Lightbox.Close />
            </Lightbox.Toolbar>
            <Lightbox.Previous />
            <Lightbox.Next />
            <LightboxCounter />
          </>
        )}
      </Lightbox>
    </div>
  );
}
// #endregion
