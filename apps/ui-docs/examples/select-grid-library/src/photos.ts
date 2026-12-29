import avocado from "./assets/avocado.jpg?image";
import bloom from "./assets/cover-bloom.jpg?image";
import cactus from "./assets/cactus.jpg?image";
import cherries from "./assets/cherries.jpg?image";
import dune from "./assets/cover-dune.jpg?image";
import ember from "./assets/cover-ember.jpg?image";
import oranges from "./assets/oranges.jpg?image";
import pine from "./assets/cover-pine.jpg?image";
import tide from "./assets/cover-tide.jpg?image";

export interface Photo {
  id: string;
  name: string;
  src: string;
  isFavourite: boolean;
}

const SHOTS = [
  { name: "Pine forest", src: pine.src },
  { name: "Dunes", src: dune.src },
  { name: "Peony", src: bloom.src },
  { name: "Evening tide", src: tide.src },
  { name: "Window sill", src: cactus.src },
  { name: "Blood oranges", src: oranges.src },
  { name: "Last light", src: ember.src },
  { name: "Cherries", src: cherries.src },
  { name: "Breakfast", src: avocado.src },
];
// Every row starts with another picture, whatever the number of columns.
export const PHOTOS: Photo[] = Array.from({ length: 60 }, (_, i) => {
  const shot = SHOTS[(i * 4 + Math.floor(i / 9)) % SHOTS.length]!;
  return { id: `photo-${i + 1}`, name: `${shot.name}, ${i + 1}`, src: shot.src, isFavourite: i === 7 };
});
