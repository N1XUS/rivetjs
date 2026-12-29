import bloom from "./assets/cover-bloom.jpg?image";
import dune from "./assets/cover-dune.jpg?image";
import ember from "./assets/cover-ember.jpg?image";
import neon from "./assets/cover-neon.jpg?image";
import pine from "./assets/cover-pine.jpg?image";
import tide from "./assets/cover-tide.jpg?image";
import avocado from "./assets/avocado.jpg?image";
import cactus from "./assets/cactus.jpg?image";
import cherries from "./assets/cherries.jpg?image";
import oranges from "./assets/oranges.jpg?image";
import type { TvShelf } from "@rivetjs/ui/tv-remote";

export const ROWS: readonly TvShelf[] = [
  {
    title: "Continue watching",
    items: [
      { id: "neon", title: "Night drive", src: neon.src },
      { id: "tide", title: "The long tide", src: tide.src },
      { id: "ember", title: "Ember", src: ember.src },
      { id: "dune", title: "Dune road", src: dune.src },
      { id: "bloom", title: "In bloom", src: bloom.src },
      { id: "pine", title: "North wood", src: pine.src },
    ],
  },
  {
    title: "From the kitchen",
    items: [
      { id: "avocado", title: "Green lunch", src: avocado.src },
      { id: "cherries", title: "Cherry cake", src: cherries.src },
      { id: "oranges", title: "Marmalade", src: oranges.src },
      { id: "cactus", title: "Desert salad", src: cactus.src },
      { id: "petals", title: "Petals", src: bloom.src },
      { id: "fire", title: "Slow fire", src: ember.src },
    ],
  },
];
