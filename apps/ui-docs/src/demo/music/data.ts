import marisol from "../../../examples/_assets/avatar-person-5.jpg?image";
import odile from "../../../examples/_assets/avatar-person-16.jpg?image";
import sami from "../../../examples/_assets/avatar-person-4.jpg?image";
import bloom from "../../../examples/_assets/cover-bloom.jpg?image";
import dune from "../../../examples/_assets/cover-dune.jpg?image";
import ember from "../../../examples/_assets/cover-ember.jpg?image";
import neon from "../../../examples/_assets/cover-neon.jpg?image";
import pine from "../../../examples/_assets/cover-pine.jpg?image";
import tide from "../../../examples/_assets/cover-tide.jpg?image";

/** Pages under `/demo/music/` (`src/routes/demo/music`), shown by the example `swipe-back-stack`. Invented artists. */
export const ARTISTS = [
  { id: "marisol-vey", name: "Marisol Vey", about: "Songs written on ferries", image: marisol.src },
  { id: "odile-faro", name: "Odile Faro", about: "Cello, tape and field recordings", image: odile.src },
  { id: "sami-okafor", name: "Sami Okafor", about: "Desert guitar, played at night", image: sami.src },
];
export type Artist = (typeof ARTISTS)[number];

/** Every album has a guest, so albums and artists lead to each other in circles. */
export const ALBUMS = [
  {
    id: "low-tide-hours",
    title: "Low Tide Hours",
    year: 2025,
    artist: "marisol-vey",
    guest: "odile-faro",
    image: tide.src,
    songs: ["Harbour Lights", "Salt in the Radio", "Slow Ferry", "Blue Hour"],
  },
  {
    id: "under-pine",
    title: "Under Pine",
    year: 2023,
    artist: "odile-faro",
    guest: "sami-okafor",
    image: pine.src,
    songs: ["Needles", "Cabin Fever Dream", "Moss", "Trailhead"],
  },
  {
    id: "dune-letters",
    title: "Dune Letters",
    year: 2022,
    artist: "sami-okafor",
    guest: "marisol-vey",
    image: dune.src,
    songs: ["Postcard from the Erg", "Tea at Four", "Long Shadow", "Well Water"],
  },
  {
    id: "ember-season",
    title: "Ember Season",
    year: 2024,
    artist: "marisol-vey",
    guest: "sami-okafor",
    image: ember.src,
    songs: ["Kindling", "Red Kite", "After the Bonfire", "Warm Front"],
  },
  {
    id: "night-bus",
    title: "Night Bus",
    year: 2025,
    artist: "odile-faro",
    guest: "marisol-vey",
    image: neon.src,
    songs: ["Platform 9", "Rain on Glass", "Last Stop"],
  },
  { id: "first-bloom", title: "First Bloom", year: 2021, artist: "sami-okafor", guest: "odile-faro", image: bloom.src, songs: ["Window Box", "April", "Bees"] },
];
export type Album = (typeof ALBUMS)[number];

export const artistOf = (id: string | undefined) => ARTISTS.find((artist) => artist.id === id);
export const albumOf = (id: string | undefined) => ALBUMS.find((album) => album.id === id);
